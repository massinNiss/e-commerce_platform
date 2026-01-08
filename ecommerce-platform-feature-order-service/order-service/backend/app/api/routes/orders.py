import uuid
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session

from app.api.deps import get_mock_user_id, verify_order_ownership
from app.core.db import get_session
from app.crud import crud_order, crud_order_item, crud_shipment, crud_shipping_address
from app.models import (
    OrderCreate,
    OrderItemCreate,
    OrderPublic,
    OrdersPublic,
    OrderUpdate,
    ShipmentCreate,
    ShipmentPublic,
    ShippingAddressCreate,
    ShippingAddressPublic,
    Message,
)

router = APIRouter()


@router.post("/", response_model=OrderPublic, status_code=status.HTTP_201_CREATED)
async def create_order(
    order_in: OrderCreate,
    user_id: uuid.UUID = Depends(get_mock_user_id),
    db: Session = Depends(get_session),
) -> OrderPublic:
    """
    Create a new order.
    
    **What this does:**
    1. Takes order data (total, tax, shipping, discount)
    2. Automatically assigns to current user (mock user for testing)
    3. Sets status to 'pending' and payment_status to 'pending'
    4. Saves to database
    5. Returns created order with ID and timestamps
    
    **Example request:**
    ```json
    {
      "user_id": "550e8400-e29b-41d4-a716-446655440000",
      "total_amount": 150.00,
      "tax_amount": 12.00,
      "shipping_amount": 5.00,
      "discount_amount": 0
    }
    ```
    
    **Example response:**
    ```json
    {
      "id": "550e8400-e29b-41d4-a716-446655440001",
      "user_id": "550e8400-e29b-41d4-a716-446655440000",
      "status": "pending",
      "payment_status": "pending",
      "total_amount": 150.00,
      "created_at": "2025-11-23T10:00:00Z"
    }
    ```
    """
    # If user_id is not provided in body, use the one from dependency (mock/token)
    print(f"DEBUG: create_order called. User ID from Dependency: {user_id}", flush=True)
    if not order_in.user_id:
        order_in.user_id = user_id
    else:
        print(f"DEBUG: create_order using User ID from body: {order_in.user_id}", flush=True)
    
    print(f"DEBUG: Creating order for User ID: {order_in.user_id}", flush=True)
    order = await crud_order.create_order(db, order_in=order_in)
    print(f"DEBUG: Order created successfully with ID: {order.id}", flush=True)
    return order


@router.get("/all", response_model=OrdersPublic)
async def list_all_orders(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_session),
) -> OrdersPublic:
    """
    List ALL orders (Admin only - in real app would need admin rights).
    """
    orders = await crud_order.get_all_orders(db, skip=skip, limit=limit)
    return OrdersPublic(data=orders, count=len(orders))


@router.get("/", response_model=OrdersPublic)
async def list_user_orders(
    skip: int = 0,
    limit: int = 100,
    user_id: uuid.UUID = Depends(get_mock_user_id),
    db: Session = Depends(get_session),
) -> OrdersPublic:
    """
    List all orders for the current user.
    
    **What this does:**
    1. Gets all orders belonging to current user (mock user for testing)
    2. Supports pagination with skip and limit
    3. Returns list of orders with count
    
    **Query parameters:**
    - `skip`: Number of records to skip (default: 0)
    - `limit`: Maximum records to return (default: 100)
    
    **Example request:**
    ```
    GET /api/v1/orders?skip=0&limit=10
    ```
    
    **Example response:**
    ```json
    {
      "data": [
        {
          "id": "550e8400-e29b-41d4-a716-446655440001",
          "user_id": "550e8400-e29b-41d4-a716-446655440000",
          "status": "pending",
          "total_amount": 150.00
        }
      ],
      "count": 1
    }
    ```
    """
    orders = await crud_order.get_user_orders(db, user_id=user_id, skip=skip, limit=limit)
    return OrdersPublic(data=orders, count=len(orders))


@router.get("/{order_id}", response_model=OrderPublic)
async def get_order(
    order_id: uuid.UUID,
    user_id: uuid.UUID = Depends(get_mock_user_id),
    db: Session = Depends(get_session),
) -> OrderPublic:
    """
    Get details of a specific order.
    
    **What this does:**
    1. Retrieves order by ID
    2. Returns full order details with all fields
    3. Verifies order exists
    
    **Path parameters:**
    - `order_id`: UUID of the order to retrieve
    
    **Example request:**
    ```
    GET /api/v1/orders/550e8400-e29b-41d4-a716-446655440001
    ```
    
    **Example response:**
    ```json
    {
      "id": "550e8400-e29b-41d4-a716-446655440001",
      "user_id": "550e8400-e29b-41d4-a716-446655440000",
      "status": "pending",
      "payment_status": "pending",
      "total_amount": 150.00,
      "tax_amount": 12.00,
      "shipping_amount": 5.00,
      "discount_amount": 0,
      "created_at": "2025-11-23T10:00:00Z",
      "updated_at": "2025-11-23T10:00:00Z"
    }
    ```
    """
    order = await verify_order_ownership(order_id, db)
    return order


@router.put("/{order_id}", response_model=OrderPublic)
async def update_order(
    order_id: uuid.UUID,
    order_in: OrderUpdate,
    user_id: uuid.UUID = Depends(get_mock_user_id),
    db: Session = Depends(get_session),
) -> OrderPublic:
    """
    Update an existing order.
    
    **What this does:**
    1. Retrieves the order
    2. Updates specified fields (status, payment_status, notes)
    3. Updates timestamp
    4. Saves changes to database
    
    **Fields you can update:**
    - `status`: pending, processing, shipped, delivered, cancelled, returned
    - `payment_status`: pending, completed, failed, refunded
    - `notes`: Order notes (max 500 chars)
    
    **Example request:**
    ```json
    {
      "status": "processing",
      "payment_status": "completed",
      "notes": "Order confirmed, preparing for shipment"
    }
    ```
    
    **Example response:**
    ```json
    {
      "id": "550e8400-e29b-41d4-a716-446655440001",
      "status": "processing",
      "payment_status": "completed",
      "updated_at": "2025-11-23T10:05:00Z"
    }
    ```
    """
    order = await verify_order_ownership(order_id, db)
    updated_order = await crud_order.update_order(db, order_obj=order, order_in=order_in)
    return updated_order


@router.delete("/{order_id}", response_model=Message)
async def delete_order(
    order_id: uuid.UUID,
    user_id: uuid.UUID = Depends(get_mock_user_id),
    db: Session = Depends(get_session),
) -> Message:
    """
    Delete a pending order.
    
    **What this does:**
    1. Retrieves the order
    2. Checks if order status is 'pending'
    3. Deletes order and all associated items, addresses, shipments
    4. Returns success message
    
    **Restrictions:**
    - Can only delete orders with status 'pending'
    - Cannot delete processed, shipped, or delivered orders
    
    **Example request:**
    ```
    DELETE /api/v1/orders/550e8400-e29b-41d4-a716-446655440001
    ```
    
    **Example response:**
    ```json
    {
      "message": "Order deleted successfully"
    }
    ```
    """
    order = await verify_order_ownership(order_id, db)
    
    if order.status != "pending":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Can only delete pending orders",
        )
    
    await crud_order.delete_order(db, order_id=order.id)
    return Message(message="Order deleted successfully")


@router.post("/{order_id}/items", status_code=status.HTTP_201_CREATED)
async def add_order_item(
    order_id: uuid.UUID,
    item_in: OrderItemCreate,
    user_id: uuid.UUID = Depends(get_mock_user_id),
    db: Session = Depends(get_session),
):
    """
    Add an item to an order.
    
    **What this does:**
    1. Verifies order exists
    2. Creates a new order item with product details
    3. Stores product snapshot (name, price, metadata)
    4. Returns created item
    
    **Required fields:**
    - `product_id`: UUID of product (from Product Service)
    - `product_name`: Name of product
    - `quantity`: How many units
    - `unit_price`: Price per unit
    - `subtotal`: quantity × unit_price
    
    **Optional fields:**
    - `product_metadata`: JSON object with product details (color, size, etc.)
    
    **Example request:**
    ```json
    {
      "product_id": "550e8400-e29b-41d4-a716-446655440002",
      "product_name": "Wireless Headphones",
      "quantity": 2,
      "unit_price": 49.99,
      "subtotal": 99.98,
      "product_metadata": {
        "color": "black",
        "brand": "Acme",
        "warranty": "2 years"
      }
    }
    ```
    
    **Example response:**
    ```json
    {
      "id": "550e8400-e29b-41d4-a716-446655440003",
      "order_id": "550e8400-e29b-41d4-a716-446655440001",
      "product_id": "550e8400-e29b-41d4-a716-446655440002",
      "product_name": "Wireless Headphones",
      "quantity": 2,
      "unit_price": 49.99,
      "subtotal": 99.98,
      "created_at": "2025-11-23T10:05:00Z"
    }
    ```
    """
    order = await verify_order_ownership(order_id, db)
    
    item_in.order_id = order_id
    item = await crud_order_item.create_item(db, item_in=item_in)
    return item


@router.get("/{order_id}/items")
async def get_order_items(
    order_id: uuid.UUID,
    user_id: uuid.UUID = Depends(get_mock_user_id),
    db: Session = Depends(get_session),
):
    """
    Get all items in an order.
    
    **What this does:**
    1. Verifies order exists
    2. Retrieves all line items in the order
    3. Returns list with item details and metadata
    
    **Example request:**
    ```
    GET /api/v1/orders/550e8400-e29b-41d4-a716-446655440001/items
    ```
    
    **Example response:**
    ```json
    {
      "data": [
        {
          "id": "550e8400-e29b-41d4-a716-446655440003",
          "order_id": "550e8400-e29b-41d4-a716-446655440001",
          "product_name": "Wireless Headphones",
          "quantity": 2,
          "unit_price": 49.99,
          "subtotal": 99.98
        }
      ],
      "count": 1
    }
    ```
    """
    order = await verify_order_ownership(order_id, db)
    items = await crud_order_item.get_order_items(db, order_id=order.id)
    return {"data": items, "count": len(items)}


@router.post("/{order_id}/shipment", response_model=ShipmentPublic, status_code=status.HTTP_201_CREATED)
async def create_shipment(
    order_id: uuid.UUID,
    shipment_in: ShipmentCreate,
    user_id: uuid.UUID = Depends(get_mock_user_id),
    db: Session = Depends(get_session),
) -> ShipmentPublic:
    """
    Create a shipment for an order.
    
    **What this does:**
    1. Verifies order exists
    2. Creates shipment record with tracking info
    3. Sets status to 'pending' (waiting to be picked up)
    4. Stores carrier and tracking number
    5. Sets estimated delivery date
    
    **Fields:**
    - `tracking_number`: Carrier's tracking number (optional)
    - `carrier`: Shipping company (UPS, FedEx, DHL, etc.) (optional)
    - `estimated_delivery`: Expected delivery date (optional)
    
    **Shipment statuses:**
    - `pending`: Created, waiting for pickup
    - `in_transit`: On the way to customer
    - `delivered`: Delivered to customer
    - `failed`: Delivery failed
    
    **Example request:**
    ```json
    {
      "tracking_number": "1Z999AA10123456784",
      "carrier": "UPS",
      "estimated_delivery": "2025-11-28T00:00:00Z"
    }
    ```
    
    **Example response:**
    ```json
    {
      "id": "550e8400-e29b-41d4-a716-446655440004",
      "order_id": "550e8400-e29b-41d4-a716-446655440001",
      "tracking_number": "1Z999AA10123456784",
      "carrier": "UPS",
      "status": "pending",
      "estimated_delivery": "2025-11-28T00:00:00Z",
      "created_at": "2025-11-23T10:05:00Z"
    }
    ```
    """
    order = await verify_order_ownership(order_id, db)
    
    shipment_in_dict = shipment_in.model_dump()
    shipment_in_dict["order_id"] = order_id
    
    # Create a simple object to pass to crud
    from app.models import Shipment
    shipment_data = Shipment(order_id=order_id, **shipment_in.model_dump())
    
    db.add(shipment_data)
    db.commit()
    db.refresh(shipment_data)
    
    return shipment_data


@router.post("/{order_id}/shipping-address", response_model=ShippingAddressPublic, status_code=status.HTTP_201_CREATED)
async def create_shipping_address(
    order_id: uuid.UUID,
    address_in: ShippingAddressCreate,
    user_id: uuid.UUID = Depends(get_mock_user_id),
    db: Session = Depends(get_session),
) -> ShippingAddressPublic:
    """
    Create or update shipping address for an order.
    
    **What this does:**
    1. Verifies order exists and belongs to user
    2. Creates shipping address with recipient and delivery info
    3. Associates address with order
    4. Returns created address with ID and timestamps
    
    **Required fields:**
    - `recipient_name`: Name of the person receiving the package
    - `street_address`: Street address
    - `city`: City name
    - `postal_code`: Postal/ZIP code
    - `country`: Country name
    
    **Optional fields:**
    - `phone_number`: Contact phone number
    - `state`: State/Province (optional)
    
    **Example request:**
    ```json
    {
      "recipient_name": "John Doe",
      "phone_number": "+1-555-0123",
      "street_address": "123 Main Street",
      "city": "New York",
      "state": "NY",
      "postal_code": "10001",
      "country": "USA"
    }
    ```
    
    **Example response:**
    ```json
    {
      "id": "550e8400-e29b-41d4-a716-446655440005",
      "order_id": "550e8400-e29b-41d4-a716-446655440001",
      "recipient_name": "John Doe",
      "phone_number": "+1-555-0123",
      "street_address": "123 Main Street",
      "city": "New York",
      "state": "NY",
      "postal_code": "10001",
      "country": "USA",
      "created_at": "2025-11-23T10:05:00Z",
      "updated_at": "2025-11-23T10:05:00Z"
    }
    ```
    """
    order = await verify_order_ownership(order_id, db)
    
    # Check if address already exists for this order
    existing_address = await crud_shipping_address.get_order_address(db, order_id=order_id)
    
    if existing_address:
        # Update existing address
        updated_address = await crud_shipping_address.update_address(
            db, 
            address_obj=existing_address, 
            address_in=address_in
        )
        return updated_address
    else:
        # Create new address - convert input to dict and add order_id
        from app.models import ShippingAddress
        address_data = address_in.model_dump()
        address_data['order_id'] = order_id
        new_address = ShippingAddress(**address_data)
        db.add(new_address)
        db.commit()
        db.refresh(new_address)
        return new_address


@router.get("/{order_id}/shipping-address", response_model=ShippingAddressPublic)
async def get_shipping_address(
    order_id: uuid.UUID,
    user_id: uuid.UUID = Depends(get_mock_user_id),
    db: Session = Depends(get_session),
) -> ShippingAddressPublic:
    """
    Get shipping address for an order.
    
    **What this does:**
    1. Verifies order exists
    2. Retrieves associated shipping address
    3. Returns address details
    
    **Example request:**
    ```
    GET /api/v1/orders/550e8400-e29b-41d4-a716-446655440001/shipping-address
    ```
    
    **Example response:**
    ```json
    {
      "id": "550e8400-e29b-41d4-a716-446655440005",
      "order_id": "550e8400-e29b-41d4-a716-446655440001",
      "recipient_name": "John Doe",
      "street_address": "123 Main Street",
      "city": "New York",
      "postal_code": "10001",
      "country": "USA"
    }
    ```
    """
    order = await verify_order_ownership(order_id, db)
    
    address = await crud_shipping_address.get_order_address(db, order_id=order_id)
    
    if not address:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Shipping address not found for this order",
        )
    
    return address


@router.put("/{order_id}/shipping-address", response_model=ShippingAddressPublic)
async def update_shipping_address(
    order_id: uuid.UUID,
    address_in: ShippingAddressCreate,
    user_id: uuid.UUID = Depends(get_mock_user_id),
    db: Session = Depends(get_session),
) -> ShippingAddressPublic:
    """
    Update shipping address for an order.
    
    **What this does:**
    1. Verifies order exists
    2. Updates associated shipping address
    3. Returns updated address details
    
    **Example request:**
    ```json
    {
      "recipient_name": "Jane Doe",
      "street_address": "456 Oak Avenue",
      "city": "Boston",
      "postal_code": "02101",
      "country": "USA"
    }
    ```
    
    **Example response:**
    ```json
    {
      "id": "550e8400-e29b-41d4-a716-446655440005",
      "order_id": "550e8400-e29b-41d4-a716-446655440001",
      "recipient_name": "Jane Doe",
      "street_address": "456 Oak Avenue",
      "city": "Boston",
      "postal_code": "02101",
      "country": "USA",
      "updated_at": "2025-11-23T10:10:00Z"
    }
    ```
    """
    order = await verify_order_ownership(order_id, db)
    
    address = await crud_shipping_address.get_order_address(db, order_id=order_id)
    
    if not address:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Shipping address not found for this order",
        )
    
    updated_address = await crud_shipping_address.update_address(
        db, 
        address_obj=address, 
        address_in=address_in
    )
    return updated_address
