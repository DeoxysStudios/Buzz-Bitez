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
