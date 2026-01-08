import uuid
from datetime import datetime, timezone
from typing import Optional

from pydantic import EmailStr
from sqlalchemy import JSON
from sqlmodel import Field, Relationship, SQLModel


def get_current_datetime() -> datetime:
    return datetime.now(timezone.utc)


# Shared properties
class UserBase(SQLModel):
    email: EmailStr = Field(unique=True, index=True, max_length=255)
    is_active: bool = True
    is_superuser: bool = False
    full_name: str | None = Field(default=None, max_length=255)


# Properties to receive via API on creation
class UserCreate(UserBase):
    password: str = Field(min_length=8, max_length=128)


class UserRegister(SQLModel):
    email: EmailStr = Field(max_length=255)
    password: str = Field(min_length=8, max_length=128)
    full_name: str | None = Field(default=None, max_length=255)


# Properties to receive via API on update, all are optional
class UserUpdate(UserBase):
    email: EmailStr | None = Field(default=None, max_length=255)  # type: ignore
    password: str | None = Field(default=None, min_length=8, max_length=128)


class UserUpdateMe(SQLModel):
    full_name: str | None = Field(default=None, max_length=255)
    email: EmailStr | None = Field(default=None, max_length=255)


class UpdatePassword(SQLModel):
    current_password: str = Field(min_length=8, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)


# Database model, database table inferred from class name
class User(UserBase, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    hashed_password: str
    email_verified: bool = False
    failed_login_attempts: int = 0
    last_failed_login: datetime | None = None
    account_locked_until: datetime | None = None
    created_at: datetime = Field(default_factory=get_current_datetime)
    updated_at: datetime = Field(default_factory=get_current_datetime)
    items: list["Item"] = Relationship(back_populates="owner", cascade_delete=True)
    profile: Optional["UserProfile"] = Relationship(back_populates="user", cascade_delete=True)
    addresses: list["Address"] = Relationship(back_populates="user", cascade_delete=True)


# Properties to return via API, id is always required
class UserPublic(UserBase):
    id: uuid.UUID


class UsersPublic(SQLModel):
    data: list[UserPublic]
    count: int


# Shared properties
class ItemBase(SQLModel):
    title: str = Field(min_length=1, max_length=255)
    description: str | None = Field(default=None, max_length=255)


# Properties to receive on item creation
class ItemCreate(ItemBase):
    pass


# Properties to receive on item update
class ItemUpdate(ItemBase):
    title: str | None = Field(default=None, min_length=1, max_length=255)  # type: ignore


# Database model, database table inferred from class name
class Item(ItemBase, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    owner_id: uuid.UUID = Field(
        foreign_key="user.id", nullable=False, ondelete="CASCADE"
    )
    owner: User | None = Relationship(back_populates="items")


# Properties to return via API, id is always required
class ItemPublic(ItemBase):
    id: uuid.UUID
    owner_id: uuid.UUID


class ItemsPublic(SQLModel):
    data: list[ItemPublic]
    count: int


# Generic message
class Message(SQLModel):
    message: str


# JSON payload containing access token
class Token(SQLModel):
    access_token: str
    token_type: str = "bearer"


# Contents of JWT token
class TokenPayload(SQLModel):
    sub: str | None = None


class NewPassword(SQLModel):
    token: str
    new_password: str = Field(min_length=8, max_length=128)


# Enhanced authentication models
class TokenResponse(SQLModel):
    access_token: str
    token_type: str = "bearer"
    user: UserPublic


class LoginResponse(SQLModel):
    access_token: str
    token_type: str = "bearer"
    user: UserPublic


class RefreshTokenRequest(SQLModel):
    refresh_token: str


class EmailVerificationRequest(SQLModel):
    token: str


class ResendVerificationEmailRequest(SQLModel):
    email: EmailStr


# UserProfile - Extended user information
class UserProfileBase(SQLModel):
    phone_number: str | None = Field(default=None, max_length=20)
    avatar_url: str | None = None
    bio: str | None = None
    preferred_language: str = Field(default="en", max_length=10)


class UserProfileCreate(UserProfileBase):
    pass


class UserProfileUpdate(UserProfileBase):
    pass


class UserProfile(UserProfileBase, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    user_id: uuid.UUID = Field(foreign_key="user.id", nullable=False, unique=True, ondelete="CASCADE")
    created_at: datetime = Field(default_factory=get_current_datetime)
    updated_at: datetime = Field(default_factory=get_current_datetime)
    user: User | None = Relationship(back_populates="profile")


# UserProfile relationship in User model
User.model_rebuild()


class UserProfilePublic(UserProfileBase):
    id: uuid.UUID
    user_id: uuid.UUID


# Address - User addresses (multiple per user)
class AddressBase(SQLModel):
    address_type: str | None = Field(default=None, max_length=20)  # home, work, other
    street_address: str | None = Field(default=None, max_length=255)
    city: str | None = Field(default=None, max_length=100)
    state: str | None = Field(default=None, max_length=100)
    postal_code: str | None = Field(default=None, max_length=20)
    country: str | None = Field(default=None, max_length=100)
    is_default: bool = False


class AddressCreate(AddressBase):
    pass


class AddressUpdate(AddressBase):
    pass


class Address(AddressBase, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    user_id: uuid.UUID = Field(foreign_key="user.id", nullable=False, ondelete="CASCADE")
    created_at: datetime = Field(default_factory=get_current_datetime)
    updated_at: datetime = Field(default_factory=get_current_datetime)
    user: User | None = Relationship(back_populates="addresses")


class AddressPublic(AddressBase):
    id: uuid.UUID
    user_id: uuid.UUID


class AddressesPublic(SQLModel):
    data: list[AddressPublic]
    count: int


# AdminLog - Audit trail for admin actions
class AdminLogBase(SQLModel):
    action: str | None = Field(default=None, max_length=50)  # create, update, delete
    entity_type: str | None = Field(default=None, max_length=100)  # Product, Order, User
    entity_id: uuid.UUID | None = None
    changes: dict | None = Field(default=None, sa_type=JSON)  # JSON of what changed
    ip_address: str | None = Field(default=None, max_length=45)


class AdminLog(AdminLogBase, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    admin_user_id: uuid.UUID = Field(foreign_key="user.id", nullable=False)
    timestamp: datetime = Field(default_factory=get_current_datetime)
    admin_user: User | None = Relationship()


class AdminLogPublic(AdminLogBase):
    id: uuid.UUID
    admin_user_id: uuid.UUID
    timestamp: datetime


class AdminLogsPublic(SQLModel):
    data: list[AdminLogPublic]
    count: int


# ChatMessage - Messaging between admin and users
class ChatMessageBase(SQLModel):
    content: str = Field(max_length=2000)


class ChatMessageCreate(ChatMessageBase):
    recipient_id: uuid.UUID | None = None  # None means admin (for client messages)


class ChatMessage(ChatMessageBase, table=True):
    """Database model for chat messages between admin and users"""
    __tablename__ = "chat_message"
    
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    sender_id: uuid.UUID = Field(foreign_key="user.id", nullable=False, index=True)
    recipient_id: uuid.UUID | None = Field(default=None, foreign_key="user.id", index=True)  # None = admin/support
    is_from_admin: bool = False  # True if sent by admin
    is_read: bool = False
    created_at: datetime = Field(default_factory=get_current_datetime)


class ChatMessagePublic(ChatMessageBase):
    id: uuid.UUID
    sender_id: uuid.UUID
    recipient_id: uuid.UUID | None
    is_from_admin: bool
    is_read: bool
    created_at: datetime
    # Include sender info for display
    sender_name: str | None = None
    sender_email: str | None = None


class ChatMessagesPublic(SQLModel):
    data: list[ChatMessagePublic]
    count: int
    unread_count: int = 0


class ConversationSummary(SQLModel):
    """Summary of a conversation for admin view"""
    user_id: uuid.UUID
    user_name: str | None
    user_email: str
    last_message: str
    last_message_time: datetime
    unread_count: int
    total_messages: int
