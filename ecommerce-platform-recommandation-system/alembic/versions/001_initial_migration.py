"""Initial migration

Revision ID: 001
Revises: 
Create Date: 2024-01-15

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = '001'
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Users table
    op.create_table(
        'users',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('external_id', sa.String(255), unique=True, nullable=False),
        sa.Column('email', sa.String(255), nullable=True),
        sa.Column('preferences', postgresql.JSONB, server_default='{}'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index('ix_users_external_id', 'users', ['external_id'])
    
    # Products table
    op.create_table(
        'products',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('external_id', sa.String(255), unique=True, nullable=False),
        sa.Column('name', sa.String(500), nullable=False),
        sa.Column('description', sa.Text, nullable=True),
        sa.Column('category', sa.String(255), nullable=True),
        sa.Column('subcategory', sa.String(255), nullable=True),
        sa.Column('brand', sa.String(255), nullable=True),
        sa.Column('price', sa.Numeric(10, 2), nullable=True),
        sa.Column('attributes', postgresql.JSONB, server_default='{}'),
        sa.Column('embedding_id', sa.BigInteger, nullable=True),
        sa.Column('is_active', sa.Boolean, server_default='true'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index('ix_products_external_id', 'products', ['external_id'])
    op.create_index('ix_products_category', 'products', ['category'])
    op.create_index('ix_products_brand', 'products', ['brand'])
    
    # Interactions table
    op.create_table(
        'interactions',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('user_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False),
        sa.Column('product_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('products.id', ondelete='CASCADE'), nullable=False),
        sa.Column('interaction_type', sa.String(50), nullable=False),
        sa.Column('weight', sa.Float, default=1.0),
        sa.Column('extra_data', postgresql.JSONB, server_default='{}'),
        sa.Column('session_id', sa.String(255), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index('idx_user_interactions', 'interactions', ['user_id', 'created_at'])
    op.create_index('idx_product_interactions', 'interactions', ['product_id', 'created_at'])
    op.create_index('idx_interaction_type', 'interactions', ['interaction_type'])
    
    # Recommendation history table
    op.create_table(
        'recommendation_history',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('user_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False),
        sa.Column('product_ids', postgresql.ARRAY(sa.String), nullable=False),
        sa.Column('scores', postgresql.ARRAY(sa.Float), nullable=True),
        sa.Column('context', sa.String(100), default='home'),
        sa.Column('model_version', sa.String(50), nullable=True),
        sa.Column('algorithm', sa.String(50), nullable=True),
        sa.Column('extra_data', postgresql.JSONB, server_default='{}'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index('idx_rec_history_user', 'recommendation_history', ['user_id', 'created_at'])
    
    # Feedback table
    op.create_table(
        'feedback',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('user_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False),
        sa.Column('product_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('products.id', ondelete='CASCADE'), nullable=False),
        sa.Column('recommendation_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('recommendation_history.id', ondelete='SET NULL'), nullable=True),
        sa.Column('feedback_type', sa.String(50), nullable=False),
        sa.Column('rating', sa.Integer, nullable=True),
        sa.Column('position', sa.Integer, nullable=True),
        sa.Column('context', postgresql.JSONB, server_default='{}'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index('idx_feedback_user', 'feedback', ['user_id', 'created_at'])
    op.create_index('idx_feedback_product', 'feedback', ['product_id'])
    
    # ML Models table
    op.create_table(
        'ml_models',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('name', sa.String(255), nullable=False),
        sa.Column('version', sa.String(50), nullable=False),
        sa.Column('model_type', sa.String(50), nullable=False),
        sa.Column('artifact_path', sa.String(500), nullable=True),
        sa.Column('metrics', postgresql.JSONB, server_default='{}'),
        sa.Column('hyperparameters', postgresql.JSONB, server_default='{}'),
        sa.Column('is_active', sa.Boolean, default=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index('idx_model_active', 'ml_models', ['name', 'is_active'])


def downgrade() -> None:
    op.drop_table('feedback')
    op.drop_table('recommendation_history')
    op.drop_table('interactions')
    op.drop_table('products')
    op.drop_table('users')
    op.drop_table('ml_models')
