from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.orm import Session

from ..lib.database import get_db, User, EmailToken
from ..services.auth import (
    hash_password, verify_password, create_access_token,
    get_current_user, generate_token, hash_token, new_id,
    grant_trial_credits
)

router = APIRouter(prefix="/auth", tags=["Authentication"])


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    full_name: str | None = None


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class VerifyRequest(BaseModel):
    token: str


class UserResponse(BaseModel):
    id: str
    email: str
    full_name: str | None
    is_email_verified: bool
    plan: str
    free_credits: int
    paid_credits: int
    total_credits: int


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


@router.post("/register", response_model=dict)
async def register(body: RegisterRequest, db: Session = Depends(get_db)):
    # Check if email exists
    existing = db.query(User).filter(User.email == body.email.lower()).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    user = User(
        id=new_id(),
        email=body.email.lower(),
        password_hash=hash_password(body.password),
        full_name=body.full_name,
        free_credits=0,
        paid_credits=0,
        plan="free"
    )
    db.add(user)
    
    # Create verification token
    raw_token = generate_token()
    token_row = EmailToken(
        id=new_id(),
        user_id=user.id,
        token_hash=hash_token(raw_token),
        token_type="verify",
        expires_at=datetime.now(timezone.utc) + timedelta(hours=24)
    )
    db.add(token_row)
    db.commit()
    
    # In production, send email here
    # For now, return the token for testing
    return {
        "message": "Account created. Verify email to activate credits.",
        "verify_token": raw_token  # Remove in production
    }


@router.post("/verify-email", response_model=TokenResponse)
async def verify_email(body: VerifyRequest, db: Session = Depends(get_db)):
    token_hash = hash_token(body.token)
    
    token_row = db.query(EmailToken).filter(
        EmailToken.token_hash == token_hash,
        EmailToken.token_type == "verify",
        EmailToken.used_at.is_(None),
        EmailToken.expires_at >= datetime.now(timezone.utc)
    ).first()
    
    if not token_row:
        raise HTTPException(status_code=400, detail="Invalid or expired token")
    
    user = db.query(User).filter(User.id == token_row.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Mark as verified and grant credits
    user.is_email_verified = True
    token_row.used_at = datetime.now(timezone.utc)
    
    if not user.trial_granted:
        grant_trial_credits(user)
    
    db.commit()
    
    # Generate access token
    access_token = create_access_token(user.id)
    
    return TokenResponse(
        access_token=access_token,
        user=UserResponse(
            id=user.id,
            email=user.email,
            full_name=user.full_name,
            is_email_verified=user.is_email_verified,
            plan=user.plan,
            free_credits=user.free_credits,
            paid_credits=user.paid_credits,
            total_credits=user.free_credits + user.paid_credits
        )
    )


@router.post("/login", response_model=TokenResponse)
async def login(body: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == body.email.lower()).first()
    
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    if not user.is_email_verified:
        raise HTTPException(status_code=403, detail="Please verify your email first")
    
    if user.is_blocked:
        raise HTTPException(status_code=403, detail="Account blocked")
    
    # Update last login
    user.last_login_at = datetime.now(timezone.utc)
    db.commit()
    
    access_token = create_access_token(user.id)
    
    return TokenResponse(
        access_token=access_token,
        user=UserResponse(
            id=user.id,
            email=user.email,
            full_name=user.full_name,
            is_email_verified=user.is_email_verified,
            plan=user.plan,
            free_credits=user.free_credits,
            paid_credits=user.paid_credits,
            total_credits=user.free_credits + user.paid_credits
        )
    )


@router.get("/me", response_model=UserResponse)
async def get_me(current_user: User = Depends(get_current_user)):
    return UserResponse(
        id=current_user.id,
        email=current_user.email,
        full_name=current_user.full_name,
        is_email_verified=current_user.is_email_verified,
        plan=current_user.plan,
        free_credits=current_user.free_credits,
        paid_credits=current_user.paid_credits,
        total_credits=current_user.free_credits + current_user.paid_credits
    )
