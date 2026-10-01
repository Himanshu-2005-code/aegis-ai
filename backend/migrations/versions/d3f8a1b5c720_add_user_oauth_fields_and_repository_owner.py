"""add user oauth fields and repository owner

Revision ID: d3f8a1b5c720
Revises: c1e9a6b2d047
Create Date: 2026-10-01 00:00:00.000000
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "d3f8a1b5c720"
down_revision: Union[str, Sequence[str], None] = "c1e9a6b2d047"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("users", sa.Column("github_id", sa.BigInteger(), nullable=False))
    op.add_column("users", sa.Column("avatar_url", sa.String(length=2048), nullable=True))
    op.add_column("users", sa.Column("plan", sa.String(length=20), server_default="free", nullable=False))
    op.add_column(
        "users",
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
    )
    op.create_index(op.f("ix_users_github_id"), "users", ["github_id"], unique=True)

    op.add_column("repositories", sa.Column("user_id", sa.Integer(), nullable=True))
    op.create_index(op.f("ix_repositories_user_id"), "repositories", ["user_id"])
    op.create_foreign_key(
        "fk_repositories_user_id_users",
        "repositories",
        "users",
        ["user_id"],
        ["id"],
        ondelete="SET NULL",
    )


def downgrade() -> None:
    op.drop_constraint("fk_repositories_user_id_users", "repositories", type_="foreignkey")
    op.drop_index(op.f("ix_repositories_user_id"), table_name="repositories")
    op.drop_column("repositories", "user_id")

    op.drop_index(op.f("ix_users_github_id"), table_name="users")
    op.drop_column("users", "updated_at")
    op.drop_column("users", "plan")
    op.drop_column("users", "avatar_url")
    op.drop_column("users", "github_id")
