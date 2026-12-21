"""promote initial staff user to admin

Revision ID: aecf2eeb08ee
Revises: f3691d577b61
Create Date: 2026-11-27 16:05:20.026924

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'aecf2eeb08ee'
down_revision: Union[str, Sequence[str], None] = 'f3691d577b61'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.execute(
    "UPDATE users SET role = 'admin' WHERE username = 'Sriram007'"
)


def downgrade() -> None:
    """Downgrade schema."""
    pass
