"""The known tags that events and user preferences share.

Event tags are still free text ("pizza", "bagels", etc), but a few families have
fixed ids so the frontend can filter and sort on them

    food type   events.food_type, one of FOOD_TYPES, e.g. "meal"
                (not repeated in the event's tags)
    dietary     "diet:<id>",      e.g. "diet:vegan"
    allergens   "allergen:<id>",  e.g. "allergen:gluten"

A user's Settings preferences (GET/PUT /me/tags) use the same ids, with
food types written as "food:<id>", e.g. ["food:meal", "diet:halal"].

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

def preference_tags() -> list[str]:
   """Every tag a user can save as a preference in Settings."""
    return [FOOD_PREFIX + f for f in FOOD_TYPES] + [DIET_PREFIX + d for d in DIETARY]

def normalize_preference_tag(tag: str) -> str:
    """Map a Settings preference to its tag: "Vegan" -> "diet:vegan",
    "HOT FOOD" or "food:meal" -> "food:meal". Raises ValueError otherwise.
    """
    key = " ".join(tag.split()).lower()
    if key.startswith(FOOD_PREFIX):
        key = key[len(FOOD_PREFIX):]
    food = food_type_id(key)
    if food is not None:
        return FOOD_PREFIX + food
    if key.startswith(DIET_PREFIX):
        key = key[len(DIET_PREFIX):]
    if key in DIETARY:
        return DIET_PREFIX + key
    raise ValueError(f"unknown preference tag {tag!r}; use one of: {', '.join(preference_tags())}")


def vocabulary() -> dict:
    """The known tags with display labels, for GET /tags."""
    def group(prefix: str, items: dict) -> list[dict]:
        return [{"tag": prefix + key, "id": key, "label": label} for key, label in items.items()]

    return {
        "food_types": group(FOOD_PREFIX, FOOD_TYPES),
        "dietary": group(DIET_PREFIX, DIETARY),
        "allergens": group(ALLERGEN_PREFIX, ALLERGENS),
    }









