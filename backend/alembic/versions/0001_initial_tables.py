"""initial tables

Revision ID: 0001
Revises:
Create Date: 2026-02-05
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers
revision = "0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "doc_types",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("name", sa.String(100), unique=True, nullable=False),
        sa.Column("title", sa.String(255), nullable=False),
        sa.Column("fields_meta", postgresql.JSONB, server_default=sa.text("'[]'::jsonb"), nullable=False),
        sa.Column("lifecycle_states", postgresql.JSONB, server_default=sa.text("'[]'::jsonb"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )

    op.create_table(
        "documents",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "doc_type_id",
            sa.String(36),
            sa.ForeignKey("doc_types.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("state", sa.String(50), server_default="draft", nullable=False),
        sa.Column("content", postgresql.JSONB, server_default=sa.text("'{}'::jsonb"), nullable=False),
        sa.Column("created_by", sa.String(255), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )

    op.create_table(
        "permissions",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "doc_type_id",
            sa.String(36),
            sa.ForeignKey("doc_types.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("group_name", sa.String(100), nullable=False),
        sa.Column("state", sa.String(50), nullable=False),
        sa.Column("can_read", sa.Boolean, server_default=sa.text("false")),
        sa.Column("can_write", sa.Boolean, server_default=sa.text("false")),
        sa.Column("can_modify", sa.Boolean, server_default=sa.text("false")),
        sa.Column("can_delete", sa.Boolean, server_default=sa.text("false")),
        sa.Column("can_approve", sa.Boolean, server_default=sa.text("false")),
        sa.UniqueConstraint("doc_type_id", "group_name", "state", name="uq_permission"),
    )

    op.create_index(
        "ix_documents_content_gin",
        "documents",
        ["content"],
        postgresql_using="gin",
    )


def downgrade() -> None:
    op.drop_index("ix_documents_content_gin", table_name="documents")
    op.drop_table("permissions")
    op.drop_table("documents")
    op.drop_table("doc_types")
