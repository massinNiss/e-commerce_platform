import uuid
from typing import Optional

from app.models import Order, OrderCreate, OrderItem, Shipment, ShippingAddress


class CRUDOrder:
    """CRUD operations for Order model"""

    async def create_order(
        self, db_session, *, order_in: OrderCreate
    ) -> Order:
        """
        Create a new order in the database.
        
        **Steps:**
        1. Create Order object from input data
        2. Use provided status/payment_status or defaults to 'pending'
        3. Add to database session
        4. Commit transaction
        5. Refresh to get created_at and id
        6. Return created order
        """
        # Exclude items and None values (so model defaults apply)
        order_data = order_in.model_dump(exclude={"items"}, exclude_none=True)
        db_obj = Order(**order_data)
        db_session.add(db_obj)
        db_session.commit()
        db_session.refresh(db_obj)

        # Create items if provided
        if order_in.items:
            for item_in in order_in.items:
                item_data = item_in.model_dump()
                item_data["order_id"] = db_obj.id
                db_item = OrderItem(**item_data)
                db_session.add(db_item)
            db_session.commit()
            db_session.refresh(db_obj)
            
        return db_obj

    async def get_order(self, db_session, order_id: uuid.UUID) -> Optional[Order]:
        """
        Retrieve a single order by its ID.
        
        **Steps:**
        1. Query database for order with matching ID
        2. Return order or None if not found
        """
        return db_session.query(Order).filter(Order.id == order_id).first()

    async def get_user_orders(
        self, db_session, user_id: uuid.UUID, skip: int = 0, limit: int = 100
    ) -> list[Order]:
        """
        Retrieve all orders for a specific user.
        
        **Steps:**
        1. Query database for all orders matching user_id
        2. Skip first 'skip' records (for pagination)
        3. Limit results to 'limit' records
        4. Return list of orders
        """
        return (
            db_session.query(Order)
            .filter(Order.user_id == user_id)
            .order_by(Order.created_at.desc())
            .offset(skip)
            .limit(limit)
            .all()
        )

    async def get_all_orders(
        self, db_session, skip: int = 0, limit: int = 100
    ) -> list[Order]:
        """
        Retrieve all orders (for admin).
        """
        return (
            db_session.query(Order)
            .order_by(Order.created_at.desc())
            .offset(skip)
            .limit(limit)
            .all()
        )

    async def update_order(
        self, db_session, *, order_obj: Order, order_in
    ) -> Order:
        """
        Update an existing order.
        
        **Steps:**
        1. Convert input to dictionary (only including fields that were set)
        2. Iterate through each field and update order object
        3. Add to database session
        4. Commit transaction
        5. Refresh to get updated_at timestamp
        6. Return updated order
        """
        order_data = order_in.model_dump(exclude_unset=True)
        for field, value in order_data.items():
            setattr(order_obj, field, value)
        db_session.add(order_obj)
        db_session.commit()
        db_session.refresh(order_obj)
        return order_obj

    async def delete_order(
        self, db_session, *, order_id: uuid.UUID
    ) -> Optional[Order]:
        """
        Delete an order and all associated data.
        
        **Steps:**
        1. Query for order by ID
        2. If found, delete from database
        3. Commit transaction
        4. Return deleted order
        
        **Note:** CASCADE DELETE will remove:
        - All OrderItems
        - ShippingAddress
        - All Shipments
        """
        obj = db_session.query(Order).filter(Order.id == order_id).first()
        if obj:
            db_session.delete(obj)
            db_session.commit()
        return obj


class CRUDOrderItem:
    """CRUD operations for OrderItem model"""

    async def create_item(self, db_session, *, item_in) -> OrderItem:
        """
        Create a new order item.
        
        **Steps:**
        1. Create OrderItem from input data
        2. Add to database session
        3. Commit transaction
        4. Refresh to get created_at
        5. Return created item
        
        **Purpose:** Stores individual product line items in an order
        """
        db_obj = OrderItem(**item_in.model_dump())
        db_session.add(db_obj)
        db_session.commit()
        db_session.refresh(db_obj)
        return db_obj

    async def get_order_items(
        self, db_session, order_id: uuid.UUID
    ) -> list[OrderItem]:
        """
        Retrieve all items in a specific order.
        
        **Steps:**
        1. Query all OrderItems matching order_id
        2. Return list of items
        """
        return (
            db_session.query(OrderItem)
            .filter(OrderItem.order_id == order_id)
            .all()
        )

    async def delete_item(self, db_session, *, item_id: uuid.UUID) -> None:
        """
        Delete a single order item.
        
        **Steps:**
        1. Query for item by ID
        2. If found, delete from database
        3. Commit transaction
        """
        obj = db_session.query(OrderItem).filter(OrderItem.id == item_id).first()
        if obj:
            db_session.delete(obj)
            db_session.commit()


class CRUDShipment:
    """CRUD operations for Shipment model"""

    async def create_shipment(self, db_session, *, shipment_in) -> Shipment:
        """
        Create a new shipment record.
        
        **Steps:**
        1. Create Shipment from input data
        2. Set status='pending' (default)
        3. Add to database session
        4. Commit transaction
        5. Refresh to get created_at
        6. Return created shipment
        """
        db_obj = Shipment(**shipment_in.model_dump())
        db_session.add(db_obj)
        db_session.commit()
        db_session.refresh(db_obj)
        return db_obj

    async def get_shipment(
        self, db_session, shipment_id: uuid.UUID
    ) -> Optional[Shipment]:
        """
        Retrieve a single shipment by ID.
        
        **Steps:**
        1. Query for shipment with matching ID
        2. Return shipment or None if not found
        """
        return (
            db_session.query(Shipment)
            .filter(Shipment.id == shipment_id)
            .first()
        )

    async def get_order_shipments(
        self, db_session, order_id: uuid.UUID
    ) -> list[Shipment]:
        """
        Retrieve all shipments for an order.
        
        **Steps:**
        1. Query all Shipments matching order_id
        2. Return list of shipments
        """
        return (
            db_session.query(Shipment)
            .filter(Shipment.order_id == order_id)
            .all()
        )

    async def update_shipment(
        self, db_session, *, shipment_obj: Shipment, shipment_in
    ) -> Shipment:
        """
        Update an existing shipment.
        
        **Steps:**
        1. Convert input to dictionary
        2. Update shipment object fields
        3. Commit transaction
        4. Refresh to get updated_at
        5. Return updated shipment
        """
        shipment_data = shipment_in.model_dump(exclude_unset=True)
        for field, value in shipment_data.items():
            setattr(shipment_obj, field, value)
        db_session.add(shipment_obj)
        db_session.commit()
        db_session.refresh(shipment_obj)
        return shipment_obj


class CRUDShippingAddress:
    """CRUD operations for ShippingAddress model"""

    async def create_address(self, db_session, *, address_in) -> ShippingAddress:
        """
        Create a new shipping address.
        
        **Steps:**
        1. Create ShippingAddress from input data
        2. Add to database session
        3. Commit transaction
        4. Refresh to get created_at
        5. Return created address
        """
        db_obj = ShippingAddress(**address_in.model_dump())
        db_session.add(db_obj)
        db_session.commit()
        db_session.refresh(db_obj)
        return db_obj

    async def get_address(self, db_session, address_id: uuid.UUID) -> Optional[ShippingAddress]:
        """
        Retrieve a single shipping address by ID.
        
        **Steps:**
        1. Query for address with matching ID
        2. Return address or None if not found
        """
        return (
            db_session.query(ShippingAddress)
            .filter(ShippingAddress.id == address_id)
            .first()
        )

    async def get_order_address(self, db_session, order_id: uuid.UUID) -> Optional[ShippingAddress]:
        """
        Retrieve the shipping address for an order.
        
        **Steps:**
        1. Query for address with matching order_id
        2. Return address or None if not found
        """
        return (
            db_session.query(ShippingAddress)
            .filter(ShippingAddress.order_id == order_id)
            .first()
        )

    async def update_address(
        self, db_session, *, address_obj: ShippingAddress, address_in
    ) -> ShippingAddress:
        """
        Update an existing shipping address.
        
        **Steps:**
        1. Convert input to dictionary
        2. Update address object fields
        3. Commit transaction
        4. Refresh to get updated_at
        5. Return updated address
        """
        address_data = address_in.model_dump(exclude_unset=True)
        for field, value in address_data.items():
            setattr(address_obj, field, value)
        db_session.add(address_obj)
        db_session.commit()
        db_session.refresh(address_obj)
        return address_obj

    async def delete_address(self, db_session, *, address_id: uuid.UUID) -> Optional[ShippingAddress]:
        """
        Delete a shipping address.
        
        **Steps:**
        1. Query for address by ID
        2. If found, delete from database
        3. Commit transaction
        4. Return deleted address
        """
        obj = db_session.query(ShippingAddress).filter(ShippingAddress.id == address_id).first()
        if obj:
            db_session.delete(obj)
            db_session.commit()
        return obj


# Initialize CRUD instances
# These are used throughout the application for database operations
crud_order = CRUDOrder()
crud_order_item = CRUDOrderItem()
crud_shipment = CRUDShipment()
crud_shipping_address = CRUDShippingAddress()
