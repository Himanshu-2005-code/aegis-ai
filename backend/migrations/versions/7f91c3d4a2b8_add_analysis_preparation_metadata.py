"""add analysis preparation metadata

Revision ID: 7f91c3d4a2b8
Revises: 3b4d7e2c1f90
Create Date: 2026-08-21 00:00:00.000000
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "7f91c3d4a2b8"
down_revision: Union[str, Sequence[str], None] = "3b4d7e2c1f90"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("analysis_runs", sa.Column("error_message", sa.Text(), nullable=True))
    op.add_column("analysis_runs", sa.Column("summary", sa.JSON(), nullable=True))


def downgrade() -> None:
    op.drop_column("analysis_runs", "summary")
    op.drop_column("analysis_runs", "error_message")
