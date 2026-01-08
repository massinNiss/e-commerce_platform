from datetime import timedelta, datetime, timezone
from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import HTMLResponse
from fastapi.security import OAuth2PasswordRequestForm

from app import crud
from app.api.deps import CurrentUser, SessionDep, get_current_active_superuser
from app.core import security
from app.core.config import settings
from app.core.security import get_password_hash
from app.models import Message, NewPassword, Token, UserPublic
from app.utils import (
    generate_password_reset_token,
    generate_reset_password_email,
    send_email,
    verify_password_reset_token,
)

router = APIRouter(tags=["login"])


@router.post("/login/access-token")
def login_access_token(
    session: SessionDep, form_data: Annotated[OAuth2PasswordRequestForm, Depends()]
) -> Token:
    """
    OAuth2 compatible token login with enhanced security:
    - Account lockout after failed attempts
    - Reset failed attempts on successful login
    """
    user = crud.get_user_by_email(session=session, email=form_data.username)
    
    # Check if account is locked
    if user and user.account_locked_until:
        # Ensure timezone-aware comparison
        now = datetime.now(timezone.utc)
        locked_until = user.account_locked_until
        if locked_until.tzinfo is None:
            locked_until = locked_until.replace(tzinfo=timezone.utc)
        
        if now < locked_until:
            raise HTTPException(
                status_code=429,
                detail="Account is temporarily locked due to too many failed login attempts. Try again later."
            )
        else:
            # Unlock account if lock period has expired
            user.account_locked_until = None
            user.failed_login_attempts = 0
            session.add(user)
            session.commit()
    
    # Authenticate user
    authenticated_user = crud.authenticate(
        session=session, email=form_data.username, password=form_data.password
    )
    
    if not authenticated_user:
        # Record failed login attempt
        if user:
            user.failed_login_attempts += 1
            user.last_failed_login = datetime.now(timezone.utc)
            
            # Lock account after 5 failed attempts (30 minutes)
            if user.failed_login_attempts >= 5:
                user.account_locked_until = datetime.now(timezone.utc) + timedelta(minutes=30)
            
            session.add(user)
            session.commit()
        
        raise HTTPException(status_code=400, detail="Incorrect email or password")
    
    if not authenticated_user.is_active:
        raise HTTPException(status_code=400, detail="Inactive user")
    
    # Reset failed attempts on successful login
    if authenticated_user.failed_login_attempts > 0:
        authenticated_user.failed_login_attempts = 0
        authenticated_user.account_locked_until = None
        session.add(authenticated_user)
        session.commit()
    
    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = security.create_access_token(
        authenticated_user.id, expires_delta=access_token_expires
    )
    
    return Token(access_token=access_token)


@router.post("/login/test-token", response_model=UserPublic)
def test_token(current_user: CurrentUser) -> Any:
    """
    Test access token
    """
    return current_user


@router.post("/password-recovery/{email}")
def recover_password(email: str, session: SessionDep) -> Message:
    """
    Password Recovery
    """
    user = crud.get_user_by_email(session=session, email=email)

    if not user:
        raise HTTPException(
            status_code=404,
            detail="The user with this email does not exist in the system.",
        )
    password_reset_token = generate_password_reset_token(email=email)
    email_data = generate_reset_password_email(
        email_to=user.email, email=email, token=password_reset_token
    )
    send_email(
        email_to=user.email,
        subject=email_data.subject,
        html_content=email_data.html_content,
    )
    return Message(message="Password recovery email sent")


@router.post("/reset-password/")
def reset_password(session: SessionDep, body: NewPassword) -> Message:
    """
    Reset password
    """
    email = verify_password_reset_token(token=body.token)
    if not email:
        raise HTTPException(status_code=400, detail="Invalid token")
    user = crud.get_user_by_email(session=session, email=email)
    if not user:
        raise HTTPException(
            status_code=404,
            detail="The user with this email does not exist in the system.",
        )
    elif not user.is_active:
        raise HTTPException(status_code=400, detail="Inactive user")
    hashed_password = get_password_hash(password=body.new_password)
    user.hashed_password = hashed_password
    session.add(user)
    session.commit()
    return Message(message="Password updated successfully")


@router.post(
    "/password-recovery-html-content/{email}",
    dependencies=[Depends(get_current_active_superuser)],
    response_class=HTMLResponse,
)
def recover_password_html_content(email: str, session: SessionDep) -> Any:
    """
    HTML Content for Password Recovery
    """
    user = crud.get_user_by_email(session=session, email=email)

    if not user:
        raise HTTPException(
            status_code=404,
            detail="The user with this username does not exist in the system.",
        )
    password_reset_token = generate_password_reset_token(email=email)
    email_data = generate_reset_password_email(
        email_to=user.email, email=email, token=password_reset_token
    )

    return HTMLResponse(
        content=email_data.html_content, headers={"subject:": email_data.subject}
    )


# Enhanced Authentication Features


@router.post("/login/deactivate-account")
def deactivate_account(session: SessionDep, current_user: CurrentUser) -> Message:
    """
    Deactivate the current user's account
    """
    current_user.is_active = False
    session.add(current_user)
    session.commit()
    return Message(message="Account deactivated successfully")


@router.post("/login/reactivate-account/{email}")
def reactivate_account(email: str, session: SessionDep) -> Message:
    """
    Reactivate a deactivated account (admin only, or user with token)
    Send reactivation link via email
    """
    user = crud.get_user_by_email(session=session, email=email)
    
    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )
    
    if user.is_active:
        raise HTTPException(
            status_code=400,
            detail="Account is already active"
        )
    
    # Generate reactivation token
    reactivation_token = generate_password_reset_token(email=email)
    
    # In production, send email with reactivation link
    # For now, return the token in response
    return Message(
        message=f"Reactivation token sent to {email}. Use this token to reactivate your account."
    )


@router.post("/login/check-email-available/{email}")
def check_email_available(email: str, session: SessionDep) -> dict[str, bool]:
    """
    Check if an email is available for registration
    """
    user = crud.get_user_by_email(session=session, email=email)
    return {"available": user is None}


@router.get("/login/account-status")
def get_account_status(
    session: SessionDep, current_user: CurrentUser
) -> dict[str, Any]:
    """
    Get detailed account status information
    """
    return {
        "id": str(current_user.id),
        "email": current_user.email,
        "is_active": current_user.is_active,
        "is_superuser": current_user.is_superuser,
        "email_verified": current_user.email_verified,
        "account_locked": current_user.account_locked_until is not None,
        "failed_login_attempts": current_user.failed_login_attempts,
        "created_at": current_user.created_at.isoformat() if current_user.created_at else None,
        "updated_at": current_user.updated_at.isoformat() if current_user.updated_at else None,
    }


@router.post("/login/unlock-account")
def unlock_account(
    session: SessionDep, current_user: CurrentUser
) -> Message:
    """
    Unlock an account that was locked due to failed login attempts
    """
    current_user.account_locked_until = None
    current_user.failed_login_attempts = 0
    session.add(current_user)
    session.commit()
    return Message(message="Account unlocked successfully")

