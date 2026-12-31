from datetime import datetime
from typing import Any
from uuid import UUID, uuid4

from sqlalchemy import DateTime, ForeignKey, String, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.db import Base
from app.projects.pattern import TrackId
from app.sounds.models import Sound


class ProjectSound(Base):
    """The sound that a track plays instead of the one of its kit.

    It is not in the pattern, so that the database gives the track back to its kit with the sound.
    """

    __tablename__ = "project_sounds"

    project_id: Mapped[UUID] = mapped_column(
        ForeignKey("projects.id", ondelete="CASCADE"), primary_key=True
    )
    track: Mapped[TrackId] = mapped_column(String, primary_key=True)
    sound_id: Mapped[UUID] = mapped_column(ForeignKey("sounds.id", ondelete="CASCADE"), index=True)
    sound: Mapped[Sound] = relationship(lazy="joined")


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
    # Changes with the name, the pattern or a sound, but not with the links.
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    chosen_sounds: Mapped[list[ProjectSound]] = relationship(
        lazy="selectin", cascade="all, delete-orphan", passive_deletes=True
    )

    @property
    def sounds(self) -> dict[TrackId, Sound]:
        return {chosen.track: chosen.sound for chosen in self.chosen_sounds}
