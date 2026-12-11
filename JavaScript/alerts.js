// SERVER_BASE_URL comes from allergens.js

const SERVER_EVENTS_URL = SERVER_BASE_URL + "/events";
const alertsList = document.getElementById("alerts-list");
const discoverAlertsList = document.getElementById("discover-alerts-list");
const allergenFilterContainer = document.getElementById("alert-allergen-filter");
const allergenHiddenNote = document.getElementById("allergen-hidden-note");

const searchInput = document.getElementById("alerts-search");
const foodTypeFilter = document.getElementById("food-type-filter");
const sortSelect = document.getElementById("alerts-sort");
const includeEndedInput = document.getElementById("include-ended");
const activeAlertsCount = document.getElementById("active-alerts");

const dietaryFilterContainer = document.getElementById("alert-dietary-filter");
const dietaryHiddenNote = document.getElementById("dietary-hidden-note");

let allEvents = [];
const pageHiddenAllergens = new Set();

// Dietary restrictions from Settings (locked on) plus any picked on this page
let userDietaryPrefs = [];
const pageRequiredDietary = new Set();

// Sorting and filtering happen on the server (GET /events query params).
// Allergens and dietary restrictions are applied here in the browser
// because they depend on user settings
const eventQuery = {
    sort: "soon",
    foodType: "",
    search: "",
    includePast: false,
};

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

function getLastEnd(event) {
    return new Date(Math.max(...event.times.map(window => new Date(window[1]))));
}

// Function to determine the status label based on the event's start time
function getStatusLabel(event) {

    const start = new Date(event.times[0][0]);
    const end = new Date(event.times[0][1]);
    const now = new Date();

    if (now > getLastEnd(event)) {
        return "Ended";
    }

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

// An event meets a restriction only if the reporter tagged it. No tag
// means unknown, so it is hidden while that restriction is on.
// Vegan food is vegetarian too.
function eventMeetsDietary(event, dietaryIds) {
    const eventDietary = getEventDietary(event);
    if (eventDietary.includes("vegan")) eventDietary.push("vegetarian");
    return dietaryIds.every(id => eventDietary.includes(id));
}

function updateDietaryHiddenNote(hiddenCount) {
    if (!dietaryHiddenNote) return;

    if (hiddenCount === 0) {
        dietaryHiddenNote.hidden = true;
        return;
    }

    const noun = hiddenCount === 1 ? "alert is" : "alerts are";
    dietaryHiddenNote.innerHTML =
        `${hiddenCount} ${noun} hidden because of the dietary restrictions in your settings. ` +
        `<a href="settings.html#alert-settings">Manage dietary restrictions</a>`;
    dietaryHiddenNote.hidden = false;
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

    const pageDietary = Array.from(pageRequiredDietary);

    const allergenSafe = allEvents.filter(
        event => !eventHasAnyAllergen(event, userAllergens)
    );
    const safeForUser = allergenSafe.filter(
        event => eventMeetsDietary(event, userDietaryPrefs)
    );
    const visibleEvents = safeForUser.filter(
        event => !eventHasAnyAllergen(event, pageAllergens)
            && eventMeetsDietary(event, pageDietary)
    );

    updateHiddenNote(allEvents.length - allergenSafe.length);
    updateDietaryHiddenNote(allergenSafe.length - safeForUser.length);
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

function renderDietaryFilter() {
    if (!dietaryFilterContainer) return;

    dietaryFilterContainer.innerHTML = DIETARY.map(diet => {
        const fromSettings = userDietaryPrefs.includes(diet.id);
        const checked = fromSettings || pageRequiredDietary.has(diet.id);

        return `
            <label
                class="allergen-chip${fromSettings ? " is-locked" : ""}"
                ${fromSettings ? 'title="Required by your dietary settings"' : ""}
            >
                <input
                    type="checkbox"
                    value="${diet.id}"
                    ${checked ? "checked" : ""}
                    ${fromSettings ? "disabled" : ""}
                >
                <span>${diet.label}</span>
            </label>
        `;
    }).join("");
}

async function loadDietaryPrefs() {
    userDietaryPrefs = getDietaryPrefs(await loadUserTagPrefs());
    renderDietaryFilter();
}

async function refreshAllergenViews() {
    await renderAllergenFilter();
    await loadDietaryPrefs();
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

    // No top-level await, classic script, where await outside an
    // async function is a SyntaxError that stops the whole file.
    renderAllergenFilter();
}

if (dietaryFilterContainer) {
    dietaryFilterContainer.addEventListener("change", async event => {
        const input = event.target;

        if (input.checked) {
            pageRequiredDietary.add(input.value);
        } else {
            pageRequiredDietary.delete(input.value);
        }

        await renderAlerts();
    });

    renderDietaryFilter();
    loadDietaryPrefs().then(() => {
        // Re-filter only once the alerts are on the page
        if (eventsLoaded) renderAlerts();
    });
}

function buildEventsUrl() {
    const params = new URLSearchParams({ sort: eventQuery.sort });

    if (eventQuery.foodType) params.set("food_type", eventQuery.foodType);
    if (eventQuery.search) params.set("q", eventQuery.search);
    if (eventQuery.includePast) params.set("include_past", "true");

    return `${SERVER_EVENTS_URL}?${params}`;
}

function updateActiveCount() {
    if (!activeAlertsCount) return;

    const now = new Date();
    const active = allEvents.filter(event => getLastEnd(event) >= now).length;
    activeAlertsCount.textContent =
        `${active} active ${active === 1 ? "alert" : "alerts"}`;
}

// Only the newest request may update the page, so a slow response for an
// old search can't overwrite a newer one
let latestLoad = 0;
let eventsLoaded = false;

async function loadEvents() {
    const thisLoad = ++latestLoad;

    try {
        const response = await fetch(buildEventsUrl());

        if (!response.ok) {
            throw new Error("Failed to load events");
        }

        // Get events from the backend
        const events = await response.json();
        if (thisLoad !== latestLoad) return;
        allEvents = events;
        eventsLoaded = true;
        updateActiveCount();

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

// Toolbar: food type buttons, search, sort, and "Show ended"
if (foodTypeFilter) {
    foodTypeFilter.addEventListener("click", event => {
        const button = event.target.closest("[data-food-type]");
        if (!button) return;

        foodTypeFilter.querySelectorAll("[data-food-type]").forEach(other => {
            const isActive = other === button;
            other.classList.toggle("active", isActive);
            other.setAttribute("aria-pressed", String(isActive));
        });

        eventQuery.foodType = button.dataset.foodType;
        loadEvents();
    });
}

if (searchInput) {
    let searchTimer;

    searchInput.addEventListener("input", () => {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => {
            eventQuery.search = searchInput.value.trim();
            loadEvents();
        }, 250);
    });
}

if (sortSelect) {
    sortSelect.value = eventQuery.sort;
    sortSelect.addEventListener("change", () => {
        eventQuery.sort = sortSelect.value;
        loadEvents();
    });
}

if (includeEndedInput) {
    includeEndedInput.addEventListener("change", () => {
        eventQuery.includePast = includeEndedInput.checked;
        loadEvents();
    });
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