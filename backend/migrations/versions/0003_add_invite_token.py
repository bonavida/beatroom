"""add invite token"""

import sqlalchemy as sa
from alembic import op

revision = "0003"
down_revision = "0002"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("projects", sa.Column("invite_token", sa.String(), nullable=True))
    op.create_unique_constraint(op.f("uq_projects_invite_token"), "projects", ["invite_token"])


def downgrade() -> None:
    op.drop_constraint(op.f("uq_projects_invite_token"), "projects", type_="unique")
    op.drop_column("projects", "invite_token")
