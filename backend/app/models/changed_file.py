from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Index, Integer, String, Text, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


class ChangedFile(Base):
    __tablename__ = "changed_files"
    __table_args__ = (
        UniqueConstraint("pull_request_id", "filename", name="uq_changed_files_pull_request_filename"),
        Index("ix_changed_files_pull_request_status", "pull_request_id", "status"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    pull_request_id: Mapped[int] = mapped_column(ForeignKey("pull_requests.id", ondelete="CASCADE"), nullable=False, index=True)
    github_file_sha: Mapped[str | None] = mapped_column(String(255), nullable=True, index=True)
    filename: Mapped[str] = mapped_column(String(1024), nullable=False)
    previous_filename: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    status: Mapped[str] = mapped_column(String(50), nullable=False)
    additions: Mapped[int] = mapped_column(Integer, nullable=False, server_default="0")
    deletions: Mapped[int] = mapped_column(Integer, nullable=False, server_default="0")
    changes: Mapped[int] = mapped_column(Integer, nullable=False, server_default="0")
    blob_url: Mapped[str | None] = mapped_column(String(2048), nullable=True)
    raw_url: Mapped[str | None] = mapped_column(String(2048), nullable=True)
    patch: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now())

    pull_request = relationship("PullRequest", back_populates="diff_files")
