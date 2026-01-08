"""Add ChatMessage table for messaging system

Revision ID: 4b5c6d7e8f90
Revises: 38a1b2c3d4e5
Create Date: 2025-12-23 12:00:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = '4b5c6d7e8f90'
down_revision = '38a1b2c3d4e5'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Create ChatMessage table for inbox messaging
    op.create_table(
        'chat_message',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('sender_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('recipient_id', postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column('content', sa.String(length=2000), nullable=False),
        sa.Column('is_from_admin', sa.Boolean(), server_default='false', nullable=False),
        sa.Column('is_read', sa.Boolean(), server_default='false', nullable=False),
        sa.Column('created_at', sa.DateTime(), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['sender_id'], ['user.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['recipient_id'], ['user.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_chat_message_sender_id'), 'chat_message', ['sender_id'])
    op.create_index(op.f('ix_chat_message_recipient_id'), 'chat_message', ['recipient_id'])
    op.create_index(op.f('ix_chat_message_created_at'), 'chat_message', ['created_at'])


def downgrade() -> None:
    op.drop_index(op.f('ix_chat_message_created_at'), table_name='chat_message')
    op.drop_index(op.f('ix_chat_message_recipient_id'), table_name='chat_message')
    op.drop_index(op.f('ix_chat_message_sender_id'), table_name='chat_message')
    op.drop_table('chat_message')
