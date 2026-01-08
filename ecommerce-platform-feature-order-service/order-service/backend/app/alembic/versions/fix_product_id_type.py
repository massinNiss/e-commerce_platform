"""Fix product_id column type from UUID to VARCHAR

Revision ID: fix_product_id_type
Revises: 30abbf5f9325
Create Date: 2025-12-22 11:20:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'fix_product_id_type'
down_revision = '30abbf5f9325'
branch_labels = None
depends_on = None


def upgrade():
    # Change product_id from UUID to VARCHAR to match the model definition
    # First, drop the existing index
    op.drop_index('ix_order_item_product_id', table_name='order_item')
    
    # Alter the column type from UUID to VARCHAR
    op.alter_column(
        'order_item',
        'product_id',
        existing_type=sa.UUID(),
        type_=sa.VARCHAR(),
        existing_nullable=False
    )
    
    # Recreate the index
    op.create_index(op.f('ix_order_item_product_id'), 'order_item', ['product_id'], unique=False)


def downgrade():
    # Revert product_id back to UUID
    op.drop_index('ix_order_item_product_id', table_name='order_item')
    
    op.alter_column(
        'order_item',
        'product_id',
        existing_type=sa.VARCHAR(),
        type_=sa.UUID(),
        existing_nullable=False
    )
    
    op.create_index(op.f('ix_order_item_product_id'), 'order_item', ['product_id'], unique=False)
