"""promote initial staff user to admin

Revision ID: 472cba5eec78
Revises: aecf2eeb08ee
Create Date: 2026-11-27 16:09:25.430713

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '472cba5eec78'
down_revision: Union[str, Sequence[str], None] = 'aecf2eeb08ee'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Promote the existing staff user to admin."""
    op.execute(
        "UPDATE users SET role = 'admin' WHERE username = 'Sriram007'"
    )


def downgrade() -> None:
    """Restore that user's teller role."""
    op.execute(
        "UPDATE users SET role = 'teller' WHERE username = 'Sriram007'"
    )
