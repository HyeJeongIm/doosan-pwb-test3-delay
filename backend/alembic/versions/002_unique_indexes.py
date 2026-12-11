"""make username, token_hash and correlation_id indexes unique"""
from alembic import op

revision = "002_unique_indexes"
down_revision = "001_initial_schema"
branch_labels = None
depends_on = None

_TARGETS = [
    ("ix_users_username", "users", "username"),
    ("ix_session_records_token_hash", "session_records", "token_hash"),
    ("ix_flow_runs_correlation_id", "flow_runs", "correlation_id"),
]


def upgrade():
    for name, table, col in _TARGETS:
        with op.batch_alter_table(table) as batch_op:
            batch_op.drop_index(name)
            batch_op.create_index(name, [col], unique=True)


def downgrade():
    for name, table, col in _TARGETS:
        with op.batch_alter_table(table) as batch_op:
            batch_op.drop_index(name)
            batch_op.create_index(name, [col], unique=False)
