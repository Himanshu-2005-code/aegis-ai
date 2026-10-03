"""add credit orders

Revision ID: e4a1f7c93b25
Revises: b7e2c9f4a816
Create Date: 2026-10-03 00:00:00.000000
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "e4a1f7c93b25"
down_revision: Union[str, Sequence[str], None] = "b7e2c9f4a816"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "credit_orders",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("package_id", sa.String(length=50), nullable=False),
        sa.Column("credits", sa.Integer(), nullable=False),
        sa.Column("amount_paise", sa.Integer(), nullable=False),
        sa.Column("currency", sa.String(length=3), server_default="INR", nullable=False),
        sa.Column("razorpay_order_id", sa.String(length=255), nullable=False),
        sa.Column("razorpay_payment_id", sa.String(length=255), nullable=True),
        sa.Column("status", sa.String(length=20), server_default="created", nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("paid_at", sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint("id"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.UniqueConstraint("razorpay_order_id"),
    )
    op.create_index(op.f("ix_credit_orders_user_id"), "credit_orders", ["user_id"])
    op.create_index(op.f("ix_credit_orders_razorpay_order_id"), "credit_orders", ["razorpay_order_id"])


def downgrade() -> None:
    op.drop_index(op.f("ix_credit_orders_razorpay_order_id"), table_name="credit_orders")
    op.drop_index(op.f("ix_credit_orders_user_id"), table_name="credit_orders")
    op.drop_table("credit_orders")
