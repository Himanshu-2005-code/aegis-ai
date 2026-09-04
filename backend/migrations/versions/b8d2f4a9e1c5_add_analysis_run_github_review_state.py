"""add analysis run github review state

Revision ID: b8d2f4a9e1c5
Revises: a4c7e21f6b3d
Create Date: 2026-09-04 00:00:01.000000
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "b8d2f4a9e1c5"
down_revision: Union[str, Sequence[str], None] = "a4c7e21f6b3d"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "analysis_runs",
        sa.Column("github_review_status", sa.String(length=50), nullable=False, server_default="not_published"),
    )
    op.add_column("analysis_runs", sa.Column("github_review_id", sa.Integer(), nullable=True))
    op.add_column("analysis_runs", sa.Column("github_review_published_at", sa.DateTime(timezone=True), nullable=True))
    op.add_column("analysis_runs", sa.Column("github_review_error", sa.Text(), nullable=True))


def downgrade() -> None:
    op.drop_column("analysis_runs", "github_review_error")
    op.drop_column("analysis_runs", "github_review_published_at")
    op.drop_column("analysis_runs", "github_review_id")
    op.drop_column("analysis_runs", "github_review_status")
