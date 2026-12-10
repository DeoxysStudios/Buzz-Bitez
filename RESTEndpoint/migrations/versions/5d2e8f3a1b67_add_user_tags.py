"""add user_tags for Settings tag preferences

Revision ID: 5d2e8f3a1b67
Revises: 4f1a2b6c8d93
Create Date: 2026-12-08 16:10:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '5d2e8f3a1b67'
down_revision: Union[str, Sequence[str], None] = '4f1a2b6c8d93'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'user_tags',
        sa.Column('username', sa.String(length=50), nullable=False),
        sa.Column('tag', sa.String(length=50), nullable=False),
        sa.ForeignKeyConstraint(['username'], ['users.username'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('username', 'tag'),
    )
    op.execute("ALTER TABLE user_tags ENABLE ROW LEVEL SECURITY")


def downgrade() -> None:
    op.drop_table('user_tags')
