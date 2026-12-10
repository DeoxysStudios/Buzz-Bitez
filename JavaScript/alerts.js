// SERVER_BASE_URL comes from allergens.js

const SERVER_EVENTS_URL = SERVER_BASE_URL + "/events";
const alertsList = document.getElementById("alerts-list");
const discoverAlertsList = document.getElementById("discover-alerts-list");
const allergenFilterContainer = document.getElementById("alert-allergen-filter");
const allergenHiddenNote = document.getElementById("allergen-hidden-note");

let allEvents = [];
const pageHiddenAllergens = new Set();

// Card colour comes from the food type (see FOOD_TYPES in tags.js)
function getEventTypeClass(event) {
    const foodType = getEventFoodType(event);
    return foodType ? foodType.cssClass : "hot-food";
}

// Card icon comes from the food type
function getEventIcon(event) {
    const foodType = getEventFoodType(event);
    return foodType ? foodType.icon : "🍽️";
}

// Readable labels for the category line: food type, dietary, other tags.
// Allergens get their own badges below.
function getCategoryLabels(event) {
    const foodType = getEventFoodType(event);
    return [
        ...(foodType ? [foodType.label] : []),
        ...getEventDietary(event).map(getDietaryLabel),
        ...getEventOtherTags(event),
    ];
}

function renderAllergenBadges(event) {
    const allergens = getEventAllergens(event);

    if (allergens.length === 0) {
        return `<div class="alert-allergens is-empty">No allergens listed</div>`;
    }

    return `
        <div class="alert-allergens">
            <span class="alert-allergens-label">Contains:</span>
            ${allergens.map(id =>
                `<span class="allergen-badge">${escapeHtml(getAllergenLabel(id))}</span>`
            ).join("")}
        </div>
    `;
}

// Function to format the event's start and end times
function formatEventTime(startTime, endTime) {

    const start = new Date(startTime);
    const end = new Date(endTime);
    const today = new Date();

    const sameDay =
        start.getFullYear() === end.getFullYear() &&
        start.getMonth() === end.getMonth() &&
        start.getDate() === end.getDate();

    const isToday =
        start.getFullYear() === today.getFullYear() &&
        start.getMonth() === today.getMonth() &&
        start.getDate() === today.getDate();

    const dateLabel = isToday
        ? "Today"
        : start.toLocaleDateString([], {
              month: "short",
              day: "numeric"
          });

    const startTimeLabel = start.toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit"
    });

    const endTimeLabel = end.toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit"
    });

    if (sameDay) {
        return `${dateLabel}, ${startTimeLabel}–${endTimeLabel}`;
    }

    return `${dateLabel}, ${startTimeLabel} – ${end.toLocaleDateString([], {
        month: "short",
        day: "numeric"
    })}, ${endTimeLabel}`;
}

// Function to determine the status label based on the event's start time
function getStatusLabel(event) {

    const start = new Date(event.times[0][0]);
    const end = new Date(event.times[0][1]);
    const now = new Date();

    // Event is currently active
    if (now >= start && now <= end) {
        return "Now";
    }

    // Start of today
    const todayStart = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
    );

    // Start of tomorrow
    const tomorrowStart = new Date(todayStart);
    tomorrowStart.setDate(tomorrowStart.getDate() + 1);

    // Start of the day after tomorrow
    const dayAfterTomorrow = new Date(todayStart);
    dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 2);


    // Event is later today
    if (start >= now && start < tomorrowStart) {
        return "Happening soon";
    }

    // Event is tomorrow
    if (start >= tomorrowStart && start < dayAfterTomorrow) {
        return "Tomorrow";
    }

    // Anything after tomorrow
    return start.toLocaleDateString([], {
        month: "short",
        day: "numeric"
    });
}

function eventHasAnyAllergen(event, allergenIds) {
    return getEventAllergens(event).some(id => allergenIds.includes(id));
}

function updateHiddenNote(hiddenCount) {
    if (!allergenHiddenNote) return;

    if (hiddenCount === 0) {
        allergenHiddenNote.hidden = true;
        return;
    }

    const noun = hiddenCount === 1 ? "alert is" : "alerts are";
    allergenHiddenNote.innerHTML =
        `${hiddenCount} ${noun} hidden because of the allergens in your settings. ` +
        `<a href="settings.html#alert-settings">Manage allergens</a>`;
    allergenHiddenNote.hidden = false;
}

async function renderAlerts() {
    if (!alertsList) return;

    const userAllergens = await loadUserAllergens();
    const pageAllergens = Array.from(pageHiddenAllergens);

    const safeForUser = allEvents.filter(
        event => !eventHasAnyAllergen(event, userAllergens)
    );
    const visibleEvents = safeForUser.filter(
        event => !eventHasAnyAllergen(event, pageAllergens)
    );

    updateHiddenNote(allEvents.length - safeForUser.length);
    displayEvents(visibleEvents, alertsList);

    if (visibleEvents.length === 0) {
        alertsList.innerHTML =
            `<p class="alerts-empty">
                No food alerts match your filters right now.
            </p>`;
    }
}

async function renderAllergenFilter() {
    if (!allergenFilterContainer) return;

    const userAllergens = await loadUserAllergens();

    allergenFilterContainer.innerHTML = ALLERGENS.map(allergen => {
        const fromSettings = userAllergens.includes(allergen.id);
        const checked = fromSettings || pageHiddenAllergens.has(allergen.id);

        return `
            <label
                class="allergen-chip${fromSettings ? " is-locked" : ""}"
                ${fromSettings ? 'title="Hidden by your allergen settings"' : ""}
            >
                <input
                    type="checkbox"
                    value="${allergen.id}"
                    ${checked ? "checked" : ""}
                    ${fromSettings ? "disabled" : ""}
                >
                <span>${allergen.label}</span>
            </label>
        `;
    }).join("");
}

async function refreshAllergenViews() {
    await renderAllergenFilter();
    await renderAlerts();
}

if (allergenFilterContainer) {
    allergenFilterContainer.addEventListener("change", async event => {
        const input = event.target;

        if (input.checked) {
            pageHiddenAllergens.add(input.value);
        } else {
            pageHiddenAllergens.delete(input.value);
        }

        await renderAlerts();
    });

    window.addEventListener("storage", async event => {
        if (event.key === ALLERGEN_STORAGE_KEY) {
            await refreshAllergenViews();
        }
    });

    window.addEventListener("pageshow", async event => {
        if (event.persisted) {
            await refreshAllergenViews();
        }
    });

    // No top-level await: this is a classic script, where await outside an
    // async function is a SyntaxError that stops the whole file.
    renderAllergenFilter();
}

async function loadEvents() {
    try {
        const response = await fetch(SERVER_EVENTS_URL);

        if (!response.ok) {
            throw new Error("Failed to load events");
        }

        // Get events from the backend
        allEvents = await response.json();

        // Display events on the Alerts page
        if (alertsList) {
            renderAlerts();
        }

        // Display events on the Discover page
        if (discoverAlertsList) {
            displayEvents(allEvents, discoverAlertsList);
        }

    } catch (error) {
        console.error("Error loading events:", error);
    }
}

function displayEvents(events, container) {

    container.innerHTML = "";

    events.forEach(function(event) {

        const card = document.createElement("article");
        const eventTypeClass = getEventTypeClass(event);
        const eventIcon = getEventIcon(event);
        const formattedTime = formatEventTime(event.times[0][0], event.times[0][1]);
        const statusLabel = getStatusLabel(event);

        card.classList.add("alert-card");

        card.innerHTML = `
            <div class="alert-image ${eventTypeClass}">

                <div class="alert-status-pill">
                    <span class="status-dot"></span>
                    ${statusLabel}
                </div>

                ${
                    event.image
                        ? `<img
                            src="${escapeHtml(event.image)}"
                            alt="${escapeHtml(event.name)}"
                            class="alert-food-photo"
                        >`
                        : `
                            <div class="alert-food-circle">
                                <span class="alert-food-icon">${eventIcon}</span>
                            </div>
                        `
                }

            </div>
            <div class="alert-content">

                <div class="alert-top-row">
                    <p class="alert-category">
                        ${getCategoryLabels(event).map(escapeHtml).join(" • ")}
                    </p>
                </div>

                <h2>
                    ${escapeHtml(event.name)}
                </h2>

                <p class="alert-host">
                    by ${escapeHtml(event.reporter)}
                </p>

                <p class="alert-description">
                    ${escapeHtml(event.description)}
                </p>

                ${renderAllergenBadges(event)}

                <div class="alert-meta">
                    <span>📍 ${escapeHtml(event.location)}</span>
                    <span>🕒 ${formattedTime}</span>
                    <span>👥 Feeds about ${escapeHtml(event.servings)}</span>
                </div>

                <div class="alert-card-footer">
                    <span>💬 ${event.enable_message_board ? "Messages enabled" : "No messages"}</span>

                    <a href="#">
                        View details →
                    </a>
                </div>

            </div>
        `;

        container.appendChild(card);
    });
}

loadEvents();