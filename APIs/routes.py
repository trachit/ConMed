"""
API Routes for conMED backend.
"""
import logging
import time
import uuid
from typing import Optional, List
from datetime import datetime

from fastapi import APIRouter, HTTPException, Depends, Query, status
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field, field_validator
from sqlalchemy.orm import Session

from Python.conDET import check_symptoms
from Python.conEX import check_treatment
from Python.conJARG import check_jargon
from Python.conASK import ask_condition, check_emergency
from Python.model import get_model, get_model_status
from Python.database import (
    init_db,
    get_db_session,
    create_user_profile,
    get_user_profile,
    get_latest_user_profile,
    update_user_profile,
    create_conversation,
    get_conversation,
    get_user_conversations,
    add_message,
    get_conversation_messages,
    delete_conversation,
    clear_user_history,
    profile_to_dict,
    conversation_to_dict,
    message_to_dict,
)

router = APIRouter()

# Initialize database on startup
init_db()

logger = logging.getLogger(__name__)


# ========================================
# Request/Response Models
# ========================================

class SymptomsRequest(BaseModel):
    symptoms: str = Field(..., min_length=1, max_length=4000, description="User's symptoms description")
    language: Optional[str] = Field(default="English", description="Response language")
    age_group: Optional[str] = Field(default="Adult (26-60)", description="User's age group")
    user_profile_id: Optional[str] = Field(default=None, description="User profile ID for persistence")
    save_to_history: bool = Field(default=True, description="Whether to save to conversation history")


class TreatmentRequest(BaseModel):
    treatment: str = Field(..., min_length=1, max_length=4000, description="Treatment/procedure name")
    language: Optional[str] = Field(default="English", description="Response language")
    age_group: Optional[str] = Field(default="Adult (26-60)", description="User's age group")
    user_profile_id: Optional[str] = Field(default=None, description="User profile ID for persistence")
    save_to_history: bool = Field(default=True, description="Whether to save to conversation history")


class JargonRequest(BaseModel):
    jargon: str = Field(..., min_length=1, max_length=4000, description="Medical term to explain")
    language: Optional[str] = Field(default="English", description="Response language")
    age_group: Optional[str] = Field(default="Adult (26-60)", description="User's age group")
    user_profile_id: Optional[str] = Field(default=None, description="User profile ID for persistence")
    save_to_history: bool = Field(default=True, description="Whether to save to conversation history")


class AskRequest(BaseModel):
    condition: str = Field(..., min_length=1, max_length=500, description="Diagnosed condition")
    question: str = Field(..., min_length=1, max_length=4000, description="Current question")
    history: Optional[List[dict]] = Field(default=None, description="Previous conversation messages")
    language: Optional[str] = Field(default="English", description="Response language")
    age_group: Optional[str] = Field(default="Adult (26-60)", description="User's age group")
    user_profile_id: Optional[str] = Field(default=None, description="User profile ID for persistence")
    conversation_id: Optional[str] = Field(default=None, description="Existing conversation ID")
    save_to_history: bool = Field(default=True, description="Whether to save to conversation history")


class UserProfileCreate(BaseModel):
    age_group: str = Field(..., description="User's age group")
    country: str = Field(..., min_length=1, max_length=100, description="User's country")
    language: str = Field(..., description="Preferred language")
    interests: str = Field(default="", max_length=500, description="Interests/hobbies")
    conditions: List[str] = Field(default=[], description="Medical conditions")
    medications: List[str] = Field(default=[], description="Current medications")
    privacy_store_conversations: bool = Field(default=True)
    privacy_analytics_opt_in: bool = Field(default=False)
    privacy_share_usage_data: bool = Field(default=False)


class UserProfileUpdate(BaseModel):
    age_group: Optional[str] = None
    country: Optional[str] = Field(default=None, min_length=1, max_length=100)
    language: Optional[str] = None
    interests: Optional[str] = Field(default=None, max_length=500)
    conditions: Optional[List[str]] = None
    medications: Optional[List[str]] = None
    privacy_store_conversations: Optional[bool] = None
    privacy_analytics_opt_in: Optional[bool] = None
    privacy_share_usage_data: Optional[bool] = None


class ConversationCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    language: str
    feature_type: str = Field(..., pattern="^(conDET|conEX|conJARG|conASK)$")
    tags: List[str] = Field(default=[])


class ApiResponse(BaseModel):
    success: bool
    data: Optional[dict] = None
    error: Optional[str] = None


# ========================================
# Helper Functions
# ========================================

def get_db():
    """Dependency to get DB session."""
    with get_db_session() as session:
        yield session


def handle_model_error(e: Exception) -> HTTPException:
    """Convert model errors to appropriate HTTP exceptions."""
    logger.error(f"Model error: {e}")
    if "Model loading failed" in str(e) or "Model inference failed" in str(e):
        return HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="AI model temporarily unavailable. Please try again later."
        )
    return HTTPException(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        detail="An error occurred processing your request."
    )


def save_interaction(
    db: Session,
    user_profile_id: Optional[str],
    feature_type: str,
    user_input: str,
    model_response: str,
    language: str,
    age_group: str,
    emergency: bool = False,
    conversation_id: Optional[str] = None,
) -> Optional[str]:
    """Save user interaction to database. Returns conversation_id."""
    if not user_profile_id:
        return None

    try:
        # Get or create conversation
        conv = None
        if conversation_id:
            conv = get_conversation(db, conversation_id)

        if not conv:
            title = user_input[:80] + ("..." if len(user_input) > 80 else "")
            conv = create_conversation(
                db,
                user_profile_id=user_profile_id,
                title=title,
                language=language,
                feature_type=feature_type,
            )

        # Save user message
        add_message(
            db,
            conversation_id=conv.id,
            role="user",
            content=user_input,
            language=language,
        )

        # Save assistant message
        add_message(
            db,
            conversation_id=conv.id,
            role="assistant",
            content=model_response,
            language=language,
            model="medgemma-1.5-4b-it",
            emergency_notice=emergency,
        )

        return conv.id
    except Exception as e:
        logger.error(f"Failed to save interaction: {e}")
        return None


# ========================================
# Health & Status Endpoints
# ========================================

@router.get("/health", response_model=dict)
async def health_check():
    """Health check endpoint with model status."""
    model_status = get_model_status()
    return {
        "status": "healthy" if model_status["loaded"] else "degraded",
        "service": "conMED API",
        "version": "1.0.0",
        "model": model_status,
        "timestamp": datetime.utcnow().isoformat(),
    }


@router.get("/ready", response_model=dict)
async def readiness_check():
    """Readiness check - verifies model is loaded."""
    model_status = get_model_status()
    if not model_status["loaded"]:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Model not loaded"
        )
    return {"ready": True}


# ========================================
# Core Medical Endpoints
# ========================================

@router.post("/conDET", response_model=dict)
async def check_symptoms_endpoint(request: SymptomsRequest, db: Session = Depends(get_db)):
    """Symptom assessment endpoint (conDET)."""
    start_time = time.time()
    try:
        tokenizer, model = get_model()
        response = check_symptoms(
            tokenizer,
            model,
            request.symptoms,
            age_group=request.age_group or "Adult (26-60)",
            language=request.language or "English",
        )

        # Check the user's description as well as the generated response.
        emergency = check_emergency(request.symptoms) or "EMERGENCY:" in response
        if emergency and "EMERGENCY:" not in response:
            response = "EMERGENCY: PLEASE SEEK IMMEDIATE MEDICAL ATTENTION\n\n" + response

        # Save to history if requested
        conv_id = None
        if request.save_to_history and request.user_profile_id:
            conv_id = save_interaction(
                db,
                request.user_profile_id,
                "conDET",
                request.symptoms,
                response,
                request.language,
                request.age_group,
                emergency=emergency,
            )

        response_time = int((time.time() - start_time) * 1000)

        return {
            "response": response,
            "emergency": emergency,
            "conversation_id": conv_id,
            "response_time_ms": response_time,
        }
    except Exception as e:
        raise handle_model_error(e)


@router.post("/conEX", response_model=dict)
async def check_treatment_endpoint(request: TreatmentRequest, db: Session = Depends(get_db)):
    """Treatment/procedure explanation endpoint (conEX)."""
    start_time = time.time()
    try:
        tokenizer, model = get_model()
        response = check_treatment(
            tokenizer,
            model,
            request.treatment,
            age_group=request.age_group or "Adult (26-60)",
            language=request.language or "English",
        )

        conv_id = None
        if request.save_to_history and request.user_profile_id:
            conv_id = save_interaction(
                db,
                request.user_profile_id,
                "conEX",
                request.treatment,
                response,
                request.language,
                request.age_group,
            )

        response_time = int((time.time() - start_time) * 1000)

        return {
            "response": response,
            "conversation_id": conv_id,
            "response_time_ms": response_time,
        }
    except Exception as e:
        raise handle_model_error(e)


@router.post("/conJARG", response_model=dict)
async def check_jargon_endpoint(request: JargonRequest, db: Session = Depends(get_db)):
    """Medical jargon explanation endpoint (conJARG)."""
    start_time = time.time()
    try:
        tokenizer, model = get_model()
        response = check_jargon(
            tokenizer,
            model,
            request.jargon,
            age_group=request.age_group or "Adult (26-60)",
            language=request.language or "English",
        )

        conv_id = None
        if request.save_to_history and request.user_profile_id:
            conv_id = save_interaction(
                db,
                request.user_profile_id,
                "conJARG",
                request.jargon,
                response,
                request.language,
                request.age_group,
            )

        response_time = int((time.time() - start_time) * 1000)

        return {
            "response": response,
            "conversation_id": conv_id,
            "response_time_ms": response_time,
        }
    except Exception as e:
        raise handle_model_error(e)


@router.post("/conASK", response_model=dict)
async def ask_condition_endpoint(request: AskRequest, db: Session = Depends(get_db)):
    """Conversational condition assistant endpoint (conASK)."""
    start_time = time.time()
    try:
        tokenizer, model = get_model()

        # Check for emergency in question
        emergency = check_emergency(request.question)

        response = ask_condition(
            tokenizer,
            model,
            condition=request.condition,
            question=request.question,
            history=request.history or [],
            age_group=request.age_group,
            language=request.language,
        )

        conv_id = None
        if request.save_to_history and request.user_profile_id:
            conv_id = save_interaction(
                db,
                request.user_profile_id,
                "conASK",
                f"[{request.condition}] {request.question}",
                response,
                request.language,
                request.age_group,
                emergency=emergency,
                conversation_id=request.conversation_id,
            )

        response_time = int((time.time() - start_time) * 1000)

        return {
            "response": response,
            "emergency": emergency,
            "conversation_id": conv_id,
            "response_time_ms": response_time,
        }
    except Exception as e:
        raise handle_model_error(e)


# ========================================
# User Profile Endpoints
# ========================================

@router.post("/user/profile", response_model=dict, status_code=status.HTTP_201_CREATED)
async def create_profile(profile: UserProfileCreate, db: Session = Depends(get_db)):
    """Create a new user profile."""
    try:
        db_profile = create_user_profile(
            db,
            age_group=profile.age_group,
            country=profile.country,
            language=profile.language,
            interests=profile.interests,
            conditions=profile.conditions,
            medications=profile.medications,
            privacy_store_conversations=profile.privacy_store_conversations,
            privacy_analytics_opt_in=profile.privacy_analytics_opt_in,
            privacy_share_usage_data=profile.privacy_share_usage_data,
        )
        return {"success": True, "data": profile_to_dict(db_profile)}
    except Exception as e:
        logger.error(f"Failed to create profile: {e}")
        raise HTTPException(status_code=500, detail="Failed to create profile")


@router.get("/user/profile", response_model=dict)
async def get_profile(profile_id: Optional[str] = Query(None), db: Session = Depends(get_db)):
    """Get user profile by ID or latest profile."""
    try:
        if profile_id:
            profile = get_user_profile(db, profile_id)
        else:
            profile = get_latest_user_profile(db)

        if not profile:
            raise HTTPException(status_code=404, detail="Profile not found")

        return {"success": True, "data": profile_to_dict(profile)}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to get profile: {e}")
        raise HTTPException(status_code=500, detail="Failed to retrieve profile")


@router.patch("/user/profile/{profile_id}", response_model=dict)
async def update_profile(profile_id: str, update: UserProfileUpdate, db: Session = Depends(get_db)):
    """Update user profile."""
    try:
        update_data = update.model_dump(exclude_unset=True)
        profile = update_user_profile(db, profile_id, **update_data)
        if not profile:
            raise HTTPException(status_code=404, detail="Profile not found")
        return {"success": True, "data": profile_to_dict(profile)}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to update profile: {e}")
        raise HTTPException(status_code=500, detail="Failed to update profile")


# ========================================
# Conversation History Endpoints
# ========================================

@router.get("/conversations", response_model=dict)
async def list_conversations(
    profile_id: str = Query(..., description="User profile ID"),
    feature_type: Optional[str] = Query(None, pattern="^(conDET|conEX|conJARG|conASK)$"),
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
):
    """List conversations for a user."""
    try:
        conversations = get_user_conversations(db, profile_id, feature_type, limit, offset)
        return {
            "success": True,
            "data": {
                "conversations": [conversation_to_dict(c) for c in conversations],
                "limit": limit,
                "offset": offset,
            },
        }
    except Exception as e:
        logger.error(f"Failed to list conversations: {e}")
        raise HTTPException(status_code=500, detail="Failed to retrieve conversations")


@router.get("/conversations/{conversation_id}", response_model=dict)
async def get_conversation_detail(conversation_id: str, db: Session = Depends(get_db)):
    """Get a conversation with all messages."""
    try:
        conversation = get_conversation(db, conversation_id)
        if not conversation:
            raise HTTPException(status_code=404, detail="Conversation not found")

        messages = get_conversation_messages(db, conversation_id)
        return {
            "success": True,
            "data": {
                **conversation_to_dict(conversation),
                "messages": [message_to_dict(m) for m in messages],
            },
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to get conversation: {e}")
        raise HTTPException(status_code=500, detail="Failed to retrieve conversation")


@router.delete("/conversations/{conversation_id}", response_model=dict)
async def delete_conversation_endpoint(conversation_id: str, db: Session = Depends(get_db)):
    """Delete a conversation."""
    try:
        success = delete_conversation(db, conversation_id)
        if not success:
            raise HTTPException(status_code=404, detail="Conversation not found")
        return {"success": True, "message": "Conversation deleted"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to delete conversation: {e}")
        raise HTTPException(status_code=500, detail="Failed to delete conversation")


@router.delete("/user/{profile_id}/history", response_model=dict)
async def clear_history(profile_id: str, db: Session = Depends(get_db)):
    """Clear all conversation history for a user."""
    try:
        count = clear_user_history(db, profile_id)
        return {"success": True, "message": f"Deleted {count} conversations"}
    except Exception as e:
        logger.error(f"Failed to clear history: {e}")
        raise HTTPException(status_code=500, detail="Failed to clear history")