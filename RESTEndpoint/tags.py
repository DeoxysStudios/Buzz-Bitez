"""The known tags that events and user preferences share.

Event tags are still free text ("pizza", "bagels", etc), but a few families have
fixed ids so the frontend can filter and sort on them

    food type   events.food_type, one of FOOD_TYPES, e.g. "meal"
                (not repeated in the event's tags)
    dietary     "diet:<id>",      e.g. "diet:vegan"
    allergens   "allergen:<id>",  e.g. "allergen:gluten"

Keep these lists in step with JavaScript/tags.js and JavaScript/allergens.js.
"""

FOOD_TYPES = {
    "meal": "Meal",
    "snacks": "Snacks",
    "dessert": "Dessert",
    "drinks": "Drinks",
}

# Older vers had these spellings (the broadcasts used "HOT FOOD").
FOOD_TYPE_ALIASES = {
    "hot food": "meal",
    "hot-food": "meal",
    "meals": "meal",
    "snack": "snacks",
    "desserts": "dessert",
    "drink": "drinks",
}

DIETARY = {
    "kosher": "Kosher",
    "halal": "Halal",
    "vegetarian": "Vegetarian",
    "vegan": "Vegan",
}

ALLERGENS = {
    "gluten": "Gluten",
    "dairy": "Dairy",
    "shellfish": "Shellfish",
    "peanuts": "Peanuts",
    "tree-nuts": "Tree nuts",
    "eggs": "Eggs",
    "sesame": "Sesame",
    "soy": "Soy",
}

FOOD_PREFIX = "food:"
DIET_PREFIX = "diet:"
ALLERGEN_PREFIX = "allergen:"


def food_type_id(value: str) -> str | None:
    """The food type id for value ("HOT FOOD" -> "meal"), or None if it isn't one"""
    key = " ".join(value.split()).lower()
    key = FOOD_TYPE_ALIASES.get(key, key)
    return key if key in FOOD_TYPES else None


def normalize_food_type(value: str | None) -> str | None:
    """Map  accepted spellings to its id, Raises ValueError for unknown types"""
    if value is None or not value.strip():
        return None
    found = food_type_id(value)
    if found is None:
        raise ValueError(f"food_type must be one of: {', '.join(FOOD_TYPES)}")
    return found


def normalize_tag(tag: str) -> str:
    """Trims, collapses spaces, lowercases, and prefixes bare dietary words

    Raises ValueError for an unknown diet or allergen id
    """
    tag = " ".join(tag.split()).lower()
    if tag in DIETARY:
        tag = DIET_PREFIX + tag
    if tag.startswith(DIET_PREFIX) and tag[len(DIET_PREFIX):] not in DIETARY:
        raise ValueError(f"unknown dietary tag {tag!r}; use one of: {', '.join(DIET_PREFIX + d for d in DIETARY)}")
    if tag.startswith(ALLERGEN_PREFIX) and tag[len(ALLERGEN_PREFIX):] not in ALLERGENS:
        raise ValueError(f"unknown allergen tag {tag!r}")
    return tag


def normalize_event_tags(tags: list[str]) -> list[str]:
    """Normalizes every tag, drops blanks, and removes duplicates (keeps order)"""
    cleaned = (normalize_tag(t) for t in tags if t.strip())
    return list(dict.fromkeys(cleaned))