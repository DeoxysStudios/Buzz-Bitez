// Switches settings sections without leaving settings.html

document.addEventListener("DOMContentLoaded", async () => {
    const links = document.querySelectorAll(".settings-menu-link");
    const panels = document.querySelectorAll(".settings-panel");

    // Switch between settings sections
    function showSection(id) {
        const target = document.getElementById(id) ? id : "account";

        panels.forEach(panel => {
            panel.classList.toggle("active", panel.id === target);
        });

        links.forEach(link => {
            link.classList.toggle("active", link.dataset.section === target);
        });
    }

    links.forEach(link => {
        link.addEventListener("click", event => {
            event.preventDefault();

            const id = link.dataset.section;
            history.replaceState(null, "", "#" + id);

            showSection(id);
        });
    });

    // Get the currently logged-in user from FastAPI
    async function getCurrentUser() {
        try {
            const response = await fetch("http://localhost:8000/me", { credentials: "include" });
            if (!response.ok) return null;
            return await response.json();
        } catch (error) {
            console.error("Could not load user:", error);
            return null;
        }
    }

    // Account management
    const accountBar = document.getElementById("account-bar");
    const signupLink = document.getElementById("settings-signup");
    const profileSection = document.getElementById("settings-profile");
    const logoutCard = document.getElementById("logout-card");
    const logoutButton = document.getElementById("logout-button");

    // Display account information from the backend session
    const currentUser = await getCurrentUser();

    if (currentUser && currentUser.username) {
        if (accountBar) accountBar.hidden = true;
        if (signupLink) signupLink.hidden = true;
        if (profileSection) profileSection.hidden = false;
        if (logoutCard) logoutCard.hidden = false;

        document.getElementById("profile-name").textContent = currentUser.full_name || currentUser.username;
        document.getElementById("profile-email").textContent = currentUser.email || "";
        document.getElementById("profile-username").textContent = currentUser.username;
    } else {
        if (accountBar) accountBar.hidden = false;
        if (signupLink) signupLink.hidden = false;
        if (profileSection) profileSection.hidden = true;
        if (logoutCard) logoutCard.hidden = true;
    }

    // Log out
    if (logoutButton) {
        logoutButton.addEventListener("click", async () => {
            try {
                const response = await fetch("http://localhost:8000/logout", { method: "POST", credentials: "include" });
                if (!response.ok) throw new Error("Logout failed");

                localStorage.removeItem("bb-user");
                sessionStorage.removeItem("bb-user");
                localStorage.removeItem("bbLoggedIn");
                sessionStorage.removeItem("bbLoggedIn");

                window.location.href = "signup.html#login";
            } catch (error) {
                console.error("Logout error:", error);
                alert("Could not log out. Please try again.");
            }
        });
    }

    // Notification toggles
    const notificationToggles = [
        {
            element: document.getElementById("Text-toggle"),
            key: "bbTextNotifications"
        },
        {
            element: document.getElementById("email-toggle"),
            key: "bbEmailNotifications"
        }
    ];

    notificationToggles.forEach(({ element, key }) => {
        if (!element) return;

        element.checked = localStorage.getItem(key) === "true";

        element.addEventListener("change", () => {
            localStorage.setItem(key, String(element.checked));
        });
    });

    // Placeholder Edit/Change links
    document.querySelectorAll('a.settings-action[href="#account"]').forEach(action => {
        action.addEventListener("click", event => {
            event.preventDefault();
        });
    });

    // Allergen preferences
    const userAllergenOptions = document.getElementById("user-allergen-options");
    const allergenSaveStatus = document.getElementById("allergen-save-status");

    if (userAllergenOptions) {
        const savedAllergens = await loadUserAllergens();

        userAllergenOptions.innerHTML = ALLERGENS.map(allergen => `
            <label class="allergen-chip">
                <input
                    type="checkbox"
                    value="${allergen.id}"
                    ${savedAllergens.includes(allergen.id) ? "checked" : ""}
                >
                <span>${allergen.label}</span>
            </label>
        `).join("");

        userAllergenOptions.addEventListener("change", async () => {
            const selected = Array.from(
                userAllergenOptions.querySelectorAll("input:checked")
            ).map(input => input.value);

            await saveUserAllergens(selected);

            if (allergenSaveStatus) {
                allergenSaveStatus.textContent = "Saved.";
            }
        });
    }

    // Food type and dietary preferences, saved  w/PUT /me/tags
    const foodTypeOptions = document.getElementById("user-food-type-options");
    const foodTypeSaveStatus = document.getElementById("food-type-save-status");
    const dietaryOptions = document.getElementById("user-dietary-options");
    const dietarySaveStatus = document.getElementById("dietary-save-status");

    if (foodTypeOptions && dietaryOptions) {
        const savedTags = await loadUserTagPrefs();

        // Same chip markup as allergens above
        const renderChips = (items, toTag) => items.map(item => `
            <label class="allergen-chip">
                <input
                    type="checkbox"
                    value="${toTag(item.id)}"
                    ${savedTags.includes(toTag(item.id)) ? "checked" : ""}
                >
                <span>${item.label}</span>
            </label>
        `).join("");

        foodTypeOptions.innerHTML = renderChips(FOOD_TYPES, foodTypeToTag);
        dietaryOptions.innerHTML = renderChips(DIETARY, dietToTag);

        const savePreferences = async statusElement => {
            const selected = Array.from(
                document.querySelectorAll(
                    "#user-food-type-options input:checked, #user-dietary-options input:checked"
                )
            ).map(input => input.value);

            const saved = currentUser && await saveUserTagPrefs(selected);

            if (statusElement) {
                statusElement.textContent = saved
                    ? "Saved."
                    : "Could not save. Please log in and try again.";
            }
        };

        foodTypeOptions.addEventListener("change", () => savePreferences(foodTypeSaveStatus));
        dietaryOptions.addEventListener("change", () => savePreferences(dietarySaveStatus));
    }

    // Show correct section when the page loads
    showSection(window.location.hash.replace("#", ""));
});
