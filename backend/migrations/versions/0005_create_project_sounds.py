"""create project sounds"""

import sqlalchemy as sa
from alembic import op

revision = "0005"
down_revision = "0004"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "project_sounds",
        sa.Column("project_id", sa.Uuid(), nullable=False),
        sa.Column("track", sa.String(), nullable=False),
        sa.Column("sound_id", sa.Uuid(), nullable=False),
        sa.ForeignKeyConstraint(
            ["project_id"],
            ["projects.id"],
            name=op.f("fk_project_sounds_project_id_projects"),
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["sound_id"],
            ["sounds.id"],
            name=op.f("fk_project_sounds_sound_id_sounds"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("project_id", "track", name=op.f("pk_project_sounds")),
    )
    op.create_index(op.f("ix_project_sounds_sound_id"), "project_sounds", ["sound_id"])


def downgrade() -> None:
    op.drop_index(op.f("ix_project_sounds_sound_id"), table_name="project_sounds")
    op.drop_table("project_sounds")
