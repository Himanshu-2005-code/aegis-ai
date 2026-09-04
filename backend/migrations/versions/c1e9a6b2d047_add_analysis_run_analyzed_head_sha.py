"""add analysis run analyzed head sha

Revision ID: c1e9a6b2d047
Revises: b8d2f4a9e1c5
Create Date: 2026-09-04 00:00:02.000000
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "c1e9a6b2d047"
down_revision: Union[str, Sequence[str], None] = "b8d2f4a9e1c5"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("analysis_runs", sa.Column("analyzed_head_sha", sa.String(length=40), nullable=True))


def downgrade() -> None:
    op.drop_column("analysis_runs", "analyzed_head_sha")
