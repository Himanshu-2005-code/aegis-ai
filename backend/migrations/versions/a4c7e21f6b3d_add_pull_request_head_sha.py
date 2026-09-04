"""add pull request head sha

Revision ID: a4c7e21f6b3d
Revises: 7f91c3d4a2b8
Create Date: 2026-09-04 00:00:00.000000
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "a4c7e21f6b3d"
down_revision: Union[str, Sequence[str], None] = "7f91c3d4a2b8"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("pull_requests", sa.Column("head_sha", sa.String(length=40), nullable=True))


def downgrade() -> None:
    op.drop_column("pull_requests", "head_sha")
