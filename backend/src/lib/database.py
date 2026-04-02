from sqlalchemy import create_engine, Column, String, Integer, Boolean, DateTime, Text, JSON, Float
from sqlalchemy.orm import declarative_base, sessionmaker
from datetime import datetime, timezone
from typing import Generator
import os

from .config import get_settings

settings = get_settings()

connect_args = {"check_same_thread": False} if "sqlite" in settings.database_url else {}
engine = create_engine(
    settings.database_url,
    connect_args=connect_args,
    pool_pre_ping=True,
    echo=settings.environment == "development"
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db() -> Generator:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def utcnow():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"
    
    id = Column(String, primary_key=True)
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    full_name = Column(String, nullable=True)
    
    is_email_verified = Column(Boolean, default=False)
    is_blocked = Column(Boolean, default=False)
    
    plan = Column(String, default="free")
    free_credits = Column(Integer, default=0)
    paid_credits = Column(Integer, default=0)
    
    trial_granted = Column(Boolean, default=False)
    
    stripe_customer_id = Column(String, nullable=True)
    stripe_subscription_id = Column(String, nullable=True)
    
    last_login_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)


class EmailToken(Base):
    __tablename__ = "email_tokens"
    
    id = Column(String, primary_key=True)
    user_id = Column(String, nullable=False, index=True)
    token_hash = Column(String, unique=True, nullable=False)
    token_type = Column(String, default="verify")  # verify, reset
    expires_at = Column(DateTime, nullable=False)
    used_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=utcnow)


class AnalysisJob(Base):
    __tablename__ = "analysis_jobs"
    
    id = Column(String, primary_key=True)
    user_id = Column(String, nullable=False, index=True)
    property_url = Column(Text, nullable=False)
    normalized_url = Column(Text, nullable=False)
    
    provider = Column(String, nullable=True)
    model = Column(String, nullable=True)
    credits_charged = Column(Integer, default=0)
    credit_source = Column(String, nullable=True)
    cached = Column(Boolean, default=False)
    
    response_json = Column(JSON, nullable=False)
    
    ip = Column(String, nullable=True)
    created_at = Column(DateTime, default=utcnow)


class AnalysisCache(Base):
    __tablename__ = "analysis_cache"
    
    id = Column(String, primary_key=True)
    cache_key = Column(String, unique=True, index=True, nullable=False)
    normalized_url = Column(Text, nullable=False)
    response_json = Column(JSON, nullable=False)
    provider = Column(String, nullable=False)
    model = Column(String, nullable=False)
    expires_at = Column(DateTime, nullable=False)
    created_at = Column(DateTime, default=utcnow)


def init_db():
    Base.metadata.create_all(bind=engine)
