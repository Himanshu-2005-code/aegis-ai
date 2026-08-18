"""backend persistence foundation

Revision ID: 9c5d8d9f9a01
Revises: 50d7aba75efd
Create Date: 2026-08-17 23:45:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "9c5d8d9f9a01"
down_revision: Union[str, Sequence[str], None] = "50d7aba75efd"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("UPDATE repositories SET owner = '' WHERE owner IS NULL")
    op.execute("UPDATE repositories SET github_id = NULL WHERE github_id = 0")

    op.add_column("repositories", sa.Column("full_name", sa.String(length=511), nullable=True))
    op.add_column("repositories", sa.Column("default_branch", sa.String(length=255), nullable=True))
    op.add_column("repositories", sa.Column("language", sa.String(length=100), nullable=True))
    op.add_column("repositories", sa.Column("status", sa.String(length=50), nullable=False, server_default="active"))
    op.add_column(
        "repositories",
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
    )

    op.execute("UPDATE repositories SET full_name = owner || '/' || name WHERE full_name IS NULL")
    op.execute("UPDATE repositories SET default_branch = 'main' WHERE default_branch IS NULL")

    op.alter_column("repositories", "github_id", existing_type=sa.Integer(), nullable=True)
    op.alter_column("repositories", "owner", existing_type=sa.String(length=255), nullable=False)
    op.alter_column("repositories", "full_name", existing_type=sa.String(length=511), nullable=False)
    op.alter_column("repositories", "default_branch", existing_type=sa.String(length=255), nullable=False)

    op.create_unique_constraint("uq_repositories_full_name", "repositories", ["full_name"])
    op.create_index("ix_repositories_owner_name", "repositories", ["owner", "name"], unique=False)
    op.create_index("ix_repositories_status", "repositories", ["status"], unique=False)
    op.create_index(op.f("ix_repositories_owner"), "repositories", ["owner"], unique=False)
    op.create_index(op.f("ix_repositories_name"), "repositories", ["name"], unique=False)

    op.create_table(
        "users",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("username", sa.String(length=255), nullable=False),
        sa.Column("email", sa.String(length=320), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_users_email"), "users", ["email"], unique=True)
    op.create_index(op.f("ix_users_username"), "users", ["username"], unique=True)

    op.create_table(
        "pull_requests",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("repository_id", sa.Integer(), nullable=False),
        sa.Column("number", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(length=1024), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("author", sa.String(length=255), nullable=False),
        sa.Column("source_branch", sa.String(length=255), nullable=False),
        sa.Column("target_branch", sa.String(length=255), nullable=False),
        sa.Column("state", sa.String(length=50), nullable=False),
        sa.Column("changed_files", sa.Integer(), server_default="0", nullable=False),
        sa.Column("additions", sa.Integer(), server_default="0", nullable=False),
        sa.Column("deletions", sa.Integer(), server_default="0", nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.ForeignKeyConstraint(["repository_id"], ["repositories.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("repository_id", "number", name="uq_pull_requests_repository_number"),
    )
    op.create_index(op.f("ix_pull_requests_author"), "pull_requests", ["author"], unique=False)
    op.create_index(op.f("ix_pull_requests_repository_id"), "pull_requests", ["repository_id"], unique=False)
    op.create_index(op.f("ix_pull_requests_state"), "pull_requests", ["state"], unique=False)
    op.create_index(
        "ix_pull_requests_repository_state",
        "pull_requests",
        ["repository_id", "state"],
        unique=False,
    )

    op.create_table(
        "analysis_runs",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("pull_request_id", sa.Integer(), nullable=False),
        sa.Column("status", sa.String(length=50), nullable=False),
        sa.Column("score", sa.Integer(), nullable=True),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.ForeignKeyConstraint(["pull_request_id"], ["pull_requests.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_analysis_runs_pull_request_created",
        "analysis_runs",
        ["pull_request_id", "created_at"],
        unique=False,
    )
    op.create_index(op.f("ix_analysis_runs_pull_request_id"), "analysis_runs", ["pull_request_id"], unique=False)
    op.create_index(op.f("ix_analysis_runs_status"), "analysis_runs", ["status"], unique=False)

    op.create_table(
        "findings",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("analysis_run_id", sa.Integer(), nullable=False),
        sa.Column("severity", sa.String(length=50), nullable=False),
        sa.Column("status", sa.String(length=50), server_default="open", nullable=False),
        sa.Column("title", sa.String(length=512), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("file_path", sa.String(length=1024), nullable=True),
        sa.Column("line_number", sa.Integer(), nullable=True),
        sa.Column("rule_id", sa.String(length=255), nullable=True),
        sa.Column("confidence", sa.Float(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.ForeignKeyConstraint(["analysis_run_id"], ["analysis_runs.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_findings_analysis_run_severity",
        "findings",
        ["analysis_run_id", "severity"],
        unique=False,
    )
    op.create_index(op.f("ix_findings_analysis_run_id"), "findings", ["analysis_run_id"], unique=False)
    op.create_index("ix_findings_status", "findings", ["status"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_findings_status", table_name="findings")
    op.drop_index(op.f("ix_findings_analysis_run_id"), table_name="findings")
    op.drop_index("ix_findings_analysis_run_severity", table_name="findings")
    op.drop_table("findings")

    op.drop_index(op.f("ix_analysis_runs_status"), table_name="analysis_runs")
    op.drop_index(op.f("ix_analysis_runs_pull_request_id"), table_name="analysis_runs")
    op.drop_index("ix_analysis_runs_pull_request_created", table_name="analysis_runs")
    op.drop_table("analysis_runs")

    op.drop_index("ix_pull_requests_repository_state", table_name="pull_requests")
    op.drop_index(op.f("ix_pull_requests_state"), table_name="pull_requests")
    op.drop_index(op.f("ix_pull_requests_repository_id"), table_name="pull_requests")
    op.drop_index(op.f("ix_pull_requests_author"), table_name="pull_requests")
    op.drop_table("pull_requests")

    op.drop_index(op.f("ix_users_username"), table_name="users")
    op.drop_index(op.f("ix_users_email"), table_name="users")
    op.drop_table("users")

    op.drop_index(op.f("ix_repositories_name"), table_name="repositories")
    op.drop_index(op.f("ix_repositories_owner"), table_name="repositories")
    op.drop_index("ix_repositories_status", table_name="repositories")
    op.drop_index("ix_repositories_owner_name", table_name="repositories")
    op.drop_constraint("uq_repositories_full_name", "repositories", type_="unique")
    op.drop_column("repositories", "updated_at")
    op.drop_column("repositories", "status")
    op.drop_column("repositories", "language")
    op.drop_column("repositories", "default_branch")
    op.drop_column("repositories", "full_name")
