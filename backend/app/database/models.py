import uuid
from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, String, UniqueConstraint, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from .engine import Base


class DocType(Base):
    """Metadata that defines a single document type (e.g. leave request).

    fields_meta   – ordered list of field descriptors rendered by the Form Designer.
    lifecycle_states – allowed states and their valid transitions for this type.
    """

    __tablename__ = "doc_types"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name: Mapped[str] = mapped_column(String(100), unique=True)
    title: Mapped[str] = mapped_column(String(255))
    fields_meta: Mapped[list] = mapped_column(JSONB, default=list)
    lifecycle_states: Mapped[list] = mapped_column(JSONB, default=list)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )


class Document(Base):
    """A single instance of a DocType filled in by a user.

    content – the user-submitted field values, keyed by the field name defined
              in the parent DocType's fields_meta.
    """

    __tablename__ = "documents"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    doc_type_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("doc_types.id", ondelete="CASCADE")
    )
    state: Mapped[str] = mapped_column(String(50), default="draft")
    content: Mapped[dict] = mapped_column(JSONB, default=dict)
    created_by: Mapped[str] = mapped_column(String(255))  # Keycloak sub claim
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )


class Permission(Base):
    """Group-level permission grant scoped to a DocType + lifecycle state.

    Keycloak owns group membership; this table only stores what each group
    is allowed to do on a particular DocType in a particular state.
    """

    __tablename__ = "permissions"
    __table_args__ = (
        UniqueConstraint("doc_type_id", "group_name", "state", name="uq_permission"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    doc_type_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("doc_types.id", ondelete="CASCADE")
    )
    group_name: Mapped[str] = mapped_column(String(100))
    state: Mapped[str] = mapped_column(String(50))
    can_read: Mapped[bool] = mapped_column(Boolean, default=False)
    can_write: Mapped[bool] = mapped_column(Boolean, default=False)
    can_modify: Mapped[bool] = mapped_column(Boolean, default=False)
    can_delete: Mapped[bool] = mapped_column(Boolean, default=False)
    can_approve: Mapped[bool] = mapped_column(Boolean, default=False)
