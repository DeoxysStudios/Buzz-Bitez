"""normalize food types and tags

Moves existing events onto the tag ids the API now accepts:
food_type becomes "meal"/"snacks"/"dessert"/"drinks", food types are
removed from event_tags (they live in events.food_type), and the bare
dietary words become "diet:<id>" tags.

Revision ID: 3c9b1e7d4a20
Revises: 7599440bb5d0
Create Date: 2026-12-08 15:30:00.000000

"""
from typing import Sequence, Union

from alembic import op


# revision identifiers, used by Alembic.
revision: str = '3c9b1e7d4a20'
down_revision: Union[str, Sequence[str], None] = '7599440bb5d0'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

# Every spelling that has been stored for a food type, mapped to its id.
FOOD_TYPES = {
    "hot food": "meal", "hot-food": "meal", "meal": "meal", "meals": "meal",
    "snack": "snacks", "snacks": "snacks",
    "dessert": "dessert", "desserts": "dessert",
    "drink": "drinks", "drinks": "drinks",
}
DIETARY = ["kosher", "halal", "vegetarian", "vegan"]


def upgrade() -> None:
    for spelling, food_id in FOOD_TYPES.items():
        # Events with no food_type get it from their tags (the old form put
        # it in both places).
        op.execute(f"""
            UPDATE events SET food_type = '{food_id}'
            WHERE food_type IS NULL AND id IN (
                SELECT event_id FROM event_tags WHERE lower(trim(tag)) = '{spelling}'
            )
        """)
        op.execute(f"UPDATE events SET food_type = '{food_id}' WHERE lower(trim(food_type)) = '{spelling}'")
        op.execute(f"DELETE FROM event_tags WHERE lower(trim(tag)) = '{spelling}'")

    for diet in DIETARY:
        op.execute(f"""
            INSERT INTO event_tags (event_id, tag)
            SELECT event_id, 'diet:{diet}' FROM event_tags WHERE lower(trim(tag)) = '{diet}'
            ON CONFLICT DO NOTHING
        """)
        op.execute(f"DELETE FROM event_tags WHERE lower(trim(tag)) = '{diet}'")


def downgrade() -> None:
    # Data-only migration: the old spellings are still accepted by the API,
    # so there is nothing to put back.
    pass
