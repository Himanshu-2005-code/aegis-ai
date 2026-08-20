"""add persisted pull request diffs

Revision ID: 3b4d7e2c1f90
Revises: 9c5d8d9f9a01
Create Date: 2026-08-20 00:00:00.000000
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "3b4d7e2c1f90"
down_revision: Union[str, Sequence[str], None] = "9c5d8d9f9a01"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("pull_requests", sa.Column("github_url", sa.String(length=2048), nullable=True))
    op.add_column("pull_requests", sa.Column("github_created_at", sa.DateTime(timezone=True), nullable=True))
    op.add_column("pull_requests", sa.Column("github_updated_at", sa.DateTime(timezone=True), nullable=True))
    op.create_table(
        "changed_files",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("pull_request_id", sa.Integer(), nullable=False),
        sa.Column("github_file_sha", sa.String(length=255), nullable=True),
        sa.Column("filename", sa.String(length=1024), nullable=False),
        sa.Column("previous_filename", sa.String(length=1024), nullable=True),
        sa.Column("status", sa.String(length=50), nullable=False),
        sa.Column("additions", sa.Integer(), server_default="0", nullable=False),
        sa.Column("deletions", sa.Integer(), server_default="0", nullable=False),
        sa.Column("changes", sa.Integer(), server_default="0", nullable=False),
        sa.Column("blob_url", sa.String(length=2048), nullable=True),
        sa.Column("raw_url", sa.String(length=2048), nullable=True),
        sa.Column("patch", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.ForeignKeyConstraint(["pull_request_id"], ["pull_requests.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("pull_request_id", "filename", name="uq_changed_files_pull_request_filename"),
    )
    op.create_index(op.f("ix_changed_files_pull_request_id"), "changed_files", ["pull_request_id"], unique=False)
    op.create_index(op.f("ix_changed_files_github_file_sha"), "changed_files", ["github_file_sha"], unique=False)
    op.create_index("ix_changed_files_pull_request_status", "changed_files", ["pull_request_id", "status"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_changed_files_pull_request_status", table_name="changed_files")
    op.drop_index(op.f("ix_changed_files_github_file_sha"), table_name="changed_files")
    op.drop_index(op.f("ix_changed_files_pull_request_id"), table_name="changed_files")
    op.drop_table("changed_files")
    op.drop_column("pull_requests", "github_url")
    op.drop_column("pull_requests", "github_updated_at")
    op.drop_column("pull_requests", "github_created_at")
