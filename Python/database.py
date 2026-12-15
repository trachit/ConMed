"""
Database models and persistence layer for conMED.
Uses SQLAlchemy with SQLite for simplicity.
"""
import os
import json
from datetime import datetime
from typing import Optional, List, Dict, Any
from contextlib import contextmanager

from sqlalchemy import (
    create_engine,
    Column,
    String,
    Text,
    DateTime,
    Integer,
    Boolean,
    Index,
    ForeignKey,
)
from sqlalchemy.orm import (
    declarative_base,
    sessionmaker,
    Session,
    relationship,
)
from sqlalchemy.pool import StaticPool

from dotenv import load_dotenv

load_dotenv()

# Database configuration
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./conmed.db")

# Create engine with appropriate settings for SQLite
engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {},
    poolclass=StaticPool if DATABASE_URL.startswith("sqlite") else None,
    echo=False,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


# ========================================
# Database Models
# ========================================

class UserProfileDB(Base):
    """User profile stored in database."""
    __tablename__ = "user_profiles"

    id = Column(String(36), primary_key=True, default=lambda: __import__("uuid").uuid4().hex)
    age_group = Column(String(50), nullable=False)
    country = Column(String(100), nullable=False)
    interests = Column(Text, nullable=True)
    language = Column(String(50), nullable=False)
    medical_conditions = Column(Text, nullable=True)  # JSON array
    medical_medications = Column(Text, nullable=True)  # JSON array
    privacy_store_conversations = Column(Boolean, default=True)
    privacy_analytics_opt_in = Column(Boolean, default=False)
    privacy_share_usage_data = Column(Boolean, default=False)
    onboarding_completed = Column(Boolean, default=False)
    onboarding_completed_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class ConversationDB(Base):
    """Conversation metadata."""
    __tablename__ = "conversations"

    id = Column(String(36), primary_key=True, default=lambda: __import__("uuid").uuid4().hex)
    user_profile_id = Column(String(36), ForeignKey("user_profiles.id"), nullable=False, index=True)
    title = Column(String(200), nullable=False)
    language = Column(String(50), nullable=False)
    feature_type = Column(String(50), nullable=False)  # 'conDET', 'conEX', 'conJARG', 'conASK'
    tags = Column(Text, nullable=True)  # JSON array
    message_count = Column(Integer, default=0)
    last_message_preview = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationship
    messages = relationship("MessageDB", back_populates="conversation", cascade="all, delete-orphan", lazy="dynamic")


class MessageDB(Base):
    """Individual message in a conversation."""
    __tablename__ = "messages"

    id = Column(String(36), primary_key=True, default=lambda: __import__("uuid").uuid4().hex)
    conversation_id = Column(String(36), ForeignKey("conversations.id"), nullable=False, index=True)
    role = Column(String(20), nullable=False)  # 'user', 'assistant', 'system'
    content = Column(Text, nullable=False)
    language = Column(String(50), nullable=True)
    model = Column(String(100), nullable=True)
    tokens_used = Column(Integer, nullable=True)
    response_time_ms = Column(Integer, nullable=True)
    structured_response = Column(Text, nullable=True)  # JSON
    emergency_notice = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)

    # Relationship
    conversation = relationship("ConversationDB", back_populates="messages")


# Indexes for common queries
Index("ix_conversations_user_updated", ConversationDB.user_profile_id, ConversationDB.updated_at.desc())
Index("ix_messages_conversation_created", MessageDB.conversation_id, MessageDB.created_at)


# ========================================
# Database Initialization
# ========================================

def init_db() -> None:
    """Create all tables if they don't exist."""
    Base.metadata.create_all(bind=engine)


@contextmanager
def get_db_session() -> Session:
    """Get a database session with automatic commit/rollback."""
    session = SessionLocal()
    try:
        yield session
        session.commit()
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()


# ========================================
# Repository Functions
# ========================================

def create_user_profile(
    session: Session,
    age_group: str,
    country: str,
    language: str,
    interests: str = "",
    conditions: List[str] = None,
    medications: List[str] = None,
    privacy_store_conversations: bool = True,
    privacy_analytics_opt_in: bool = False,
    privacy_share_usage_data: bool = False,
) -> UserProfileDB:
    """Create a new user profile."""
    profile = UserProfileDB(
        age_group=age_group,
        country=country,
        language=language,
        interests=interests,
        medical_conditions=json.dumps(conditions or []),
        medical_medications=json.dumps(medications or []),
        privacy_store_conversations=privacy_store_conversations,
        privacy_analytics_opt_in=privacy_analytics_opt_in,
        privacy_share_usage_data=privacy_share_usage_data,
        onboarding_completed=True,
        onboarding_completed_at=datetime.utcnow(),
    )
    session.add(profile)
    session.flush()
    return profile


def get_user_profile(session: Session, profile_id: str) -> Optional[UserProfileDB]:
    """Get user profile by ID."""
    return session.query(UserProfileDB).filter(UserProfileDB.id == profile_id).first()


def get_latest_user_profile(session: Session) -> Optional[UserProfileDB]:
    """Get the most recently created user profile."""
    return session.query(UserProfileDB).order_by(UserProfileDB.created_at.desc()).first()


def update_user_profile(session: Session, profile_id: str, **kwargs) -> Optional[UserProfileDB]:
    """Update user profile fields."""
    profile = get_user_profile(session, profile_id)
    if not profile:
        return None

    # Handle JSON fields
    if "conditions" in kwargs:
        kwargs["medical_conditions"] = json.dumps(kwargs.pop("conditions"))
    if "medications" in kwargs:
        kwargs["medical_medications"] = json.dumps(kwargs.pop("medications"))

    for key, value in kwargs.items():
        if hasattr(profile, key):
            setattr(profile, key, value)

    profile.updated_at = datetime.utcnow()
    session.flush()
    return profile


def create_conversation(
    session: Session,
    user_profile_id: str,
    title: str,
    language: str,
    feature_type: str,
    tags: List[str] = None,
) -> ConversationDB:
    """Create a new conversation."""
    conversation = ConversationDB(
        user_profile_id=user_profile_id,
        title=title,
        language=language,
        feature_type=feature_type,
        tags=json.dumps(tags or []),
    )
    session.add(conversation)
    session.flush()
    return conversation


def get_conversation(session: Session, conversation_id: str) -> Optional[ConversationDB]:
    """Get conversation by ID with messages."""
    return session.query(ConversationDB).filter(ConversationDB.id == conversation_id).first()


def get_user_conversations(
    session: Session,
    user_profile_id: str,
    feature_type: Optional[str] = None,
    limit: int = 50,
    offset: int = 0,
) -> List[ConversationDB]:
    """Get conversations for a user, optionally filtered by feature type."""
    query = session.query(ConversationDB).filter(
        ConversationDB.user_profile_id == user_profile_id
    )
    if feature_type:
        query = query.filter(ConversationDB.feature_type == feature_type)
    return query.order_by(ConversationDB.updated_at.desc()).offset(offset).limit(limit).all()


def add_message(
    session: Session,
    conversation_id: str,
    role: str,
    content: str,
    language: Optional[str] = None,
    model: Optional[str] = None,
    tokens_used: Optional[int] = None,
    response_time_ms: Optional[int] = None,
    structured_response: Optional[Dict] = None,
    emergency_notice: bool = False,
) -> MessageDB:
    """Add a message to a conversation."""
    message = MessageDB(
        conversation_id=conversation_id,
        role=role,
        content=content,
        language=language,
        model=model,
        tokens_used=tokens_used,
        response_time_ms=response_time_ms,
        structured_response=json.dumps(structured_response) if structured_response else None,
        emergency_notice=emergency_notice,
    )
    session.add(message)

    # Update conversation metadata
    conversation = session.query(ConversationDB).filter(ConversationDB.id == conversation_id).first()
    if conversation:
        conversation.message_count += 1
        conversation.last_message_preview = content[:200]
        conversation.updated_at = datetime.utcnow()

    session.flush()
    return message


def get_conversation_messages(
    session: Session,
    conversation_id: str,
    limit: int = 100,
    offset: int = 0,
) -> List[MessageDB]:
    """Get messages for a conversation in chronological order."""
    return (
        session.query(MessageDB)
        .filter(MessageDB.conversation_id == conversation_id)
        .order_by(MessageDB.created_at.asc())
        .offset(offset)
        .limit(limit)
        .all()
    )


def delete_conversation(session: Session, conversation_id: str) -> bool:
    """Delete a conversation and all its messages."""
    conversation = get_conversation(session, conversation_id)
    if not conversation:
        return False
    session.delete(conversation)
    return True


def clear_user_history(session: Session, user_profile_id: str) -> int:
    """Delete all conversations for a user. Returns count deleted."""
    conversations = session.query(ConversationDB).filter(
        ConversationDB.user_profile_id == user_profile_id
    ).all()
    for conversation in conversations:
        session.delete(conversation)
    session.flush()
    return len(conversations)


# ========================================
# Helper: Convert DB models to dict for API responses
# ========================================

def profile_to_dict(profile: UserProfileDB) -> Dict[str, Any]:
    """Convert UserProfileDB to dictionary."""
    return {
        "id": profile.id,
        "ageGroup": profile.age_group,
        "country": profile.country,
        "interests": profile.interests,
        "language": profile.language,
        "medicalContext": {
            "conditions": json.loads(profile.medical_conditions or "[]"),
            "medications": json.loads(profile.medical_medications or "[]"),
        },
        "privacyPreferences": {
            "storeConversations": profile.privacy_store_conversations,
            "analyticsOptIn": profile.privacy_analytics_opt_in,
            "shareUsageData": profile.privacy_share_usage_data,
        },
        "onboardingCompleted": profile.onboarding_completed,
        "onboardingCompletedAt": profile.onboarding_completed_at.isoformat() if profile.onboarding_completed_at else None,
        "createdAt": profile.created_at.isoformat(),
        "updatedAt": profile.updated_at.isoformat(),
    }


def conversation_to_dict(conv: ConversationDB, include_messages: bool = False) -> Dict[str, Any]:
    """Convert ConversationDB to dictionary."""
    result = {
        "id": conv.id,
        "title": conv.title,
        "createdAt": conv.created_at.isoformat(),
        "updatedAt": conv.updated_at.isoformat(),
        "messageCount": conv.message_count,
        "lastMessagePreview": conv.last_message_preview,
        "language": conv.language,
        "featureType": conv.feature_type,
        "tags": json.loads(conv.tags or "[]"),
    }
    if include_messages:
        result["messages"] = [message_to_dict(m) for m in conv.messages]
    return result


def message_to_dict(msg: MessageDB) -> Dict[str, Any]:
    """Convert MessageDB to dictionary."""
    return {
        "id": msg.id,
        "role": msg.role,
        "content": msg.content,
        "timestamp": msg.created_at.isoformat(),
        "metadata": {
            "language": msg.language,
            "model": msg.model,
            "tokensUsed": msg.tokens_used,
            "responseTime": msg.response_time_ms,
            "structuredResponse": json.loads(msg.structured_response) if msg.structured_response else None,
            "emergencyNotice": msg.emergency_notice,
        },
    }