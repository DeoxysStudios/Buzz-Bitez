// Known tags shared by every page. Load after allergens.js.
// Keep these lists in step with RESTEndpoint/tags.py.
//
//   food type   event.food_type: "meal", "snacks", "dessert" or "drinks"
//   dietary     "diet:<id>" in event.tags, e.g. "diet:vegan"
//   allergens   "allergen:<id>" in event.tags (see allergens.js)

const FOOD_TYPES = [
    { id: "meal",    label: "Meal",    icon: "🍕", cssClass: "hot-food" },
    { id: "snacks",  label: "Snacks",  icon: "🥯", cssClass: "snacks" },
    { id: "dessert", label: "Dessert", icon: "🧁", cssClass: "dessert" },
    { id: "drinks",  label: "Drinks",  icon: "🥤", cssClass: "drinks" },
];

// Spellings stored before food types had ids (the old form sent "HOT FOOD").
const FOOD_TYPE_ALIASES = {
    "hot food": "meal",
    "hot-food": "meal",
    "meals": "meal",
    "snack": "snacks",
    "desserts": "dessert",
    "drink": "drinks",
};

const DIETARY = [
    { id: "kosher",     label: "Kosher" },
    { id: "halal",      label: "Halal" },
    { id: "vegetarian", label: "Vegetarian" },
    { id: "vegan",      label: "Vegan" },
];

const DIET_TAG_PREFIX = "diet:";
const FOOD_TAG_PREFIX = "food:";

// logged-in user's Settings preferences (food:<id> and diet:<id>).
// Uses session cookie, so user must be logged in
const SERVER_MY_TAGS_URL = SERVER_BASE_URL + "/me/tags";

function findFoodType(value) {
    if (!value) return null;
    let key = String(value).trim().toLowerCase();
    key = FOOD_TYPE_ALIASES[key] || key;
    return FOOD_TYPES.find(type => type.id === key) || null;
}

// The event's food type entry, or null. Falls back to the tags for events
// saved before food_type was normalized.
function getEventFoodType(event) {
    return findFoodType(event.food_type)
        || (event.tags || []).map(findFoodType).find(Boolean)
        || null;
}

function dietToTag(id) {
    return DIET_TAG_PREFIX + id;
}

function getEventDietary(event) {
    const knownIds = DIETARY.map(d => d.id);
    return (event.tags || [])
        .map(tag => tag.toLowerCase())
        .map(tag => tag.startsWith(DIET_TAG_PREFIX) ? tag.slice(DIET_TAG_PREFIX.length) : tag)
        .filter(id => knownIds.includes(id));
}

function getDietaryLabel(id) {
    const match = DIETARY.find(d => d.id === id);
    return match ? match.label : id;
}

// Free-text tags only: no food type, dietary, or allergen tags.
function getEventOtherTags(event) {
    const dietIds = DIETARY.map(d => d.id);
    return (event.tags || []).filter(tag => {
        const lower = tag.toLowerCase();
        return !lower.startsWith(ALLERGEN_TAG_PREFIX)
            && !lower.startsWith(DIET_TAG_PREFIX)
            && !dietIds.includes(lower)
            && !findFoodType(lower);
    });
}

// Escape text before putting it into innerHTML.
function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function foodTypeToTag(id) {
    return FOOD_TAG_PREFIX + id;
}

// Returns the saved preference tags, or [] when logged out or offline.
async function loadUserTagPrefs() {
    try {
        const response = await fetch(SERVER_MY_TAGS_URL, { credentials: "include" });
        if (!response.ok) return [];
        const data = await response.json();
        return Array.isArray(data.tags) ? data.tags : [];
    } catch {
        return [];
    }
}

// Replaces the saved preference tags. Returns true if the server saved them.
async function saveUserTagPrefs(tags) {
    try {
        const response = await fetch(SERVER_MY_TAGS_URL, {
            method: "PUT",
            credentials: "include",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ tags })
        });
        return response.ok;
    } catch {
        return false;
    }
}

// The dietary ids from a list of preference tags, e.g. ["vegan"].
function getDietaryPrefs(tags) {
    return tags
        .filter(tag => tag.startsWith(DIET_TAG_PREFIX))
        .map(tag => tag.slice(DIET_TAG_PREFIX.length));
}
