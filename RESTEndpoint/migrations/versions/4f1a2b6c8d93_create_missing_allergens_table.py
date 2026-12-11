"""
    Quick addition of non-present allergin tables

Revision ID: 4f1a2b6c8d93
Revises: 3c9b1e7d4a20
Create Date: 2026-12-08 15:45:00.000000

"""
from typing import Sequence, Union

from alembic import op


# revision identifiers, used by Alembic.
revision: str = '4f1a2b6c8d93'
down_revision: Union[str, Sequence[str], None] = '3c9b1e7d4a20'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("""
        CREATE TABLE IF NOT EXISTS allergens (
            username VARCHAR(50) NOT NULL REFERENCES users (username) ON DELETE CASCADE,
            allergen VARCHAR(50) NOT NULL,
            CONSTRAINT allergens_pkey PRIMARY KEY (username, allergen)
        )
    """)
    op.execute("ALTER TABLE allergens ENABLE ROW LEVEL SECURITY")


def downgrade() -> None:
    # Leave the table in place: databases that had it before this revision
    # still need it, and models.py expects it.
    pass
