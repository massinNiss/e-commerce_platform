"""
Message API routes for inbox functionality.
Provides endpoints for sending/receiving messages between admin and users.
"""
import uuid
from typing import Any

from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, col, func, select

from app.api.deps import CurrentUser, SessionDep, get_current_active_superuser
from app.models import (
    ChatMessage,
    ChatMessageCreate,
    ChatMessagePublic,
    ChatMessagesPublic,
    ConversationSummary,
    User,
)

router = APIRouter(prefix="/messages", tags=["messages"])


@router.get("/", response_model=ChatMessagesPublic)
def get_my_messages(
    session: SessionDep,
    current_user: CurrentUser,
    skip: int = 0,
    limit: int = 50,
) -> Any:
    """
    Get all messages for the current user's inbox.
    Returns messages where user is sender or recipient.
    """
    # Get messages where user is sender or recipient
    statement = (
        select(ChatMessage)
        .where(
            (ChatMessage.sender_id == current_user.id) |
            (ChatMessage.recipient_id == current_user.id)
        )
        .order_by(col(ChatMessage.created_at).desc())
        .offset(skip)
        .limit(limit)
    )
    messages = session.exec(statement).all()
    
    # Get total count
    count_statement = (
        select(func.count())
        .select_from(ChatMessage)
        .where(
            (ChatMessage.sender_id == current_user.id) |
            (ChatMessage.recipient_id == current_user.id)
        )
    )
    total_count = session.exec(count_statement).one()
    
    # Get unread count
    unread_statement = (
        select(func.count())
        .select_from(ChatMessage)
        .where(
            (ChatMessage.recipient_id == current_user.id) &
            (ChatMessage.is_read == False)
        )
    )
    unread_count = session.exec(unread_statement).one()
    
    # Enrich with sender info
    result_messages = []
    for msg in messages:
        sender = session.get(User, msg.sender_id)
        result_messages.append(ChatMessagePublic(
            id=msg.id,
            content=msg.content,
            sender_id=msg.sender_id,
            recipient_id=msg.recipient_id,
            is_from_admin=msg.is_from_admin,
            is_read=msg.is_read,
            created_at=msg.created_at,
            sender_name=sender.full_name if sender else None,
            sender_email=sender.email if sender else None,
        ))
    
    return ChatMessagesPublic(
        data=result_messages,
        count=total_count,
        unread_count=unread_count
    )


@router.get("/unread-count")
def get_unread_count(
    session: SessionDep,
    current_user: CurrentUser,
) -> dict:
    """Get the count of unread messages for the current user."""
    statement = (
        select(func.count())
        .select_from(ChatMessage)
        .where(
            (ChatMessage.recipient_id == current_user.id) &
            (ChatMessage.is_read == False)
        )
    )
    count = session.exec(statement).one()
    return {"unread_count": count}


@router.post("/", response_model=ChatMessagePublic)
def send_message(
    *,
    session: SessionDep,
    current_user: CurrentUser,
    message_in: ChatMessageCreate,
) -> Any:
    """
    Send a message.
    - Regular users send to admin (recipient_id = None)
    - Admins send to specific users (recipient_id = user's UUID)
    """
    is_admin = current_user.is_superuser
    
    message = ChatMessage(
        content=message_in.content,
        sender_id=current_user.id,
        recipient_id=message_in.recipient_id if is_admin else None,
        is_from_admin=is_admin,
        is_read=False,
    )
    
    session.add(message)
    session.commit()
    session.refresh(message)
    
    return ChatMessagePublic(
        id=message.id,
        content=message.content,
        sender_id=message.sender_id,
        recipient_id=message.recipient_id,
        is_from_admin=message.is_from_admin,
        is_read=message.is_read,
        created_at=message.created_at,
        sender_name=current_user.full_name,
        sender_email=current_user.email,
    )


@router.put("/{message_id}/read")
def mark_message_as_read(
    *,
    session: SessionDep,
    current_user: CurrentUser,
    message_id: uuid.UUID,
) -> dict:
    """Mark a message as read."""
    message = session.get(ChatMessage, message_id)
    if not message:
        raise HTTPException(status_code=404, detail="Message not found")
    
    # Only recipient can mark as read
    if message.recipient_id != current_user.id and not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    message.is_read = True
    session.add(message)
    session.commit()
    
    return {"status": "marked as read"}


@router.put("/mark-all-read")
def mark_all_as_read(
    session: SessionDep,
    current_user: CurrentUser,
) -> dict:
    """Mark all messages as read for the current user."""
    statement = (
        select(ChatMessage)
        .where(
            (ChatMessage.recipient_id == current_user.id) &
            (ChatMessage.is_read == False)
        )
    )
    messages = session.exec(statement).all()
    
    for msg in messages:
        msg.is_read = True
        session.add(msg)
    
    session.commit()
    return {"status": "all marked as read", "count": len(messages)}


# Admin-only endpoints
@router.get("/admin/conversations", response_model=list[ConversationSummary])
def get_all_conversations(
    session: SessionDep,
    current_user: User = Depends(get_current_active_superuser),
) -> Any:
    """
    Get all conversations for admin view.
    Groups messages by user and shows summary.
    """
    # Get all unique users who have sent messages (not from admin)
    statement = (
        select(ChatMessage.sender_id)
        .where(ChatMessage.is_from_admin == False)
        .distinct()
    )
    sender_ids = session.exec(statement).all()
    
    conversations = []
    for sender_id in sender_ids:
        user = session.get(User, sender_id)
        if not user:
            continue
            
        # Get last message from this user
        last_msg_stmt = (
            select(ChatMessage)
            .where(
                ((ChatMessage.sender_id == sender_id) & (ChatMessage.is_from_admin == False)) |
                ((ChatMessage.recipient_id == sender_id) & (ChatMessage.is_from_admin == True))
            )
            .order_by(col(ChatMessage.created_at).desc())
            .limit(1)
        )
        last_msg = session.exec(last_msg_stmt).first()
        
        if not last_msg:
            continue
        
        # Count unread from this user
        unread_stmt = (
            select(func.count())
            .select_from(ChatMessage)
            .where(
                (ChatMessage.sender_id == sender_id) &
                (ChatMessage.is_from_admin == False) &
                (ChatMessage.is_read == False)
            )
        )
        unread = session.exec(unread_stmt).one()
        
        # Count total messages in conversation
        total_stmt = (
            select(func.count())
            .select_from(ChatMessage)
            .where(
                ((ChatMessage.sender_id == sender_id) & (ChatMessage.is_from_admin == False)) |
                ((ChatMessage.recipient_id == sender_id) & (ChatMessage.is_from_admin == True))
            )
        )
        total = session.exec(total_stmt).one()
        
        conversations.append(ConversationSummary(
            user_id=sender_id,
            user_name=user.full_name,
            user_email=user.email,
            last_message=last_msg.content[:100] + "..." if len(last_msg.content) > 100 else last_msg.content,
            last_message_time=last_msg.created_at,
            unread_count=unread,
            total_messages=total,
        ))
    
    # Sort by last message time
    conversations.sort(key=lambda c: c.last_message_time, reverse=True)
    return conversations


@router.get("/admin/user/{user_id}", response_model=ChatMessagesPublic)
def get_user_messages(
    *,
    session: SessionDep,
    current_user: User = Depends(get_current_active_superuser),
    user_id: uuid.UUID,
    skip: int = 0,
    limit: int = 50,
) -> Any:
    """Get all messages for a specific user (admin view)."""
    statement = (
        select(ChatMessage)
        .where(
            ((ChatMessage.sender_id == user_id) & (ChatMessage.is_from_admin == False)) |
            ((ChatMessage.recipient_id == user_id) & (ChatMessage.is_from_admin == True))
        )
        .order_by(col(ChatMessage.created_at).asc())  # Ascending for chat view
        .offset(skip)
        .limit(limit)
    )
    messages = session.exec(statement).all()
    
    # Count
    count_statement = (
        select(func.count())
        .select_from(ChatMessage)
        .where(
            ((ChatMessage.sender_id == user_id) & (ChatMessage.is_from_admin == False)) |
            ((ChatMessage.recipient_id == user_id) & (ChatMessage.is_from_admin == True))
        )
    )
    total_count = session.exec(count_statement).one()
    
    # Enrich with sender info
    result_messages = []
    for msg in messages:
        sender = session.get(User, msg.sender_id)
        result_messages.append(ChatMessagePublic(
            id=msg.id,
            content=msg.content,
            sender_id=msg.sender_id,
            recipient_id=msg.recipient_id,
            is_from_admin=msg.is_from_admin,
            is_read=msg.is_read,
            created_at=msg.created_at,
            sender_name=sender.full_name if sender else None,
            sender_email=sender.email if sender else None,
        ))
    
    # Mark messages from this user as read
    for msg in messages:
        if msg.sender_id == user_id and not msg.is_read:
            msg.is_read = True
            session.add(msg)
    session.commit()
    
    return ChatMessagesPublic(
        data=result_messages,
        count=total_count,
        unread_count=0  # We just marked them as read
    )
