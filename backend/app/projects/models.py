from datetime import datetime
from typing import Any
from uuid import UUID, uuid4

from sqlalchemy import DateTime, ForeignKey, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base


class Project(Base):
    __tablename__ = "projects"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    owner_id: Mapped[UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    name: Mapped[str]
    pattern: Mapped[dict[str, Any]] = mapped_column(JSONB)
    # Not hashed like the one of a session, because the owner can see the link again.
    share_token: Mapped[str | None] = mapped_column(unique=True)
    # The same, for the link that lets others change the beat.
    invite_token: Mapped[str | None] = mapped_column(unique=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    # Changes with the name or the pattern, but not with the link.
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
