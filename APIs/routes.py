import logging
from typing import Callable, List, Optional

from fastapi import APIRouter, HTTPException, Query
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel, Field

from Python.chat import check_general
from Python.conDET import check_symptoms
from Python.conEX import check_treatment
from Python.conJARG import check_jargon
from Python.model import (
    ModelConfigurationError,
    ModelRequestError,
    get_client,
    get_provider_name,
    is_offline_mode,
    is_provider_configured,
)
from Python.phrasebook import get_offline_pack
from Python.safety import evaluate_red_flags
from Python.storage import delete_conversation, list_history, save_exchange

router = APIRouter()
logger = logging.getLogger(__name__)


class SurveyProfile(BaseModel):
    ageGroup: str = ""
    country: str = ""
    conditions: List[str] = Field(default_factory=list)
    medications: List[str] = Field(default_factory=list)
    interests: str = ""
    language: str = "en"
    localLanguage: str = "ja"


class BaseContextRequest(BaseModel):
    profile: Optional[SurveyProfile] = None
    native_language: Optional[str] = None
    local_language: Optional[str] = None
    country: Optional[str] = None
    conversation_id: Optional[str] = None
    save_history: bool = False  # Privacy-by-default: server persistence requires opt-in


class SymptomsRequest(BaseContextRequest):
    symptoms: str = Field(..., max_length=4000)


class TreatmentRequest(BaseContextRequest):
    treatment: str = Field(..., max_length=4000)


class JargonRequest(BaseContextRequest):
    jargon: str = Field(..., max_length=4000)


class GeneralRequest(BaseContextRequest):
    question: str = Field(..., max_length=4000)


def _summarize_profile(profile: Optional[SurveyProfile]) -> str:
    if not profile:
        return ""
    parts = []
    if profile.ageGroup:
        parts.append(f"age group={profile.ageGroup}")
    if profile.country:
        parts.append(f"country={profile.country}")
    if profile.conditions:
        parts.append(f"conditions={', '.join(profile.conditions[:10])}")
    if profile.medications:
        parts.append(f"medications={', '.join(profile.medications[:10])}")
    if profile.interests:
        parts.append(f"focus={profile.interests[:120]}")
    return "; ".join(parts)


def _resolve_context(req: BaseContextRequest):
    native = req.native_language or (req.profile.language if req.profile else "en")
    local = req.local_language or (req.profile.localLanguage if req.profile else "ja")
    country = req.country or (req.profile.country if req.profile else None)
    return _summarize_profile(req.profile), native, local, country


@router.get("/health")
async def health():
    return {
        "status": "ok",
        "provider": get_provider_name(),
        "configured": is_provider_configured(),
        "offline_mode": is_offline_mode(),
    }


@router.get("/offline/pack")
async def offline_pack(
    native_language: str = Query("en"),
    local_language: str = Query("ja"),
):
    return get_offline_pack(native_language=native_language, local_language=local_language)


@router.get("/history")
async def get_history(
    conversation_id: Optional[str] = Query(None),
    limit: int = Query(50, ge=1, le=200),
):
    return {"messages": list_history(conversation_id=conversation_id, limit=limit)}


@router.delete("/history/{conversation_id}")
async def remove_history(conversation_id: str):
    deleted = delete_conversation(conversation_id)
    return {"deleted_messages": deleted, "conversation_id": conversation_id}


async def _answer(
    request: BaseContextRequest,
    text: str,
    mode: str,
    processor: Callable,
):
    profile_summary, native, local, country = _resolve_context(request)
    safety = evaluate_red_flags(text, country=country)
    try:
        client = get_client()
        response = await run_in_threadpool(
            processor,
            client,
            text,
            profile_summary=profile_summary,
            native_language=native,
            local_language=local,
            country=country,
        )
    except ModelConfigurationError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except ModelRequestError as exc:
        logger.error(
            "Model provider request failed (%s)",
            type(exc.__cause__).__name__ if exc.__cause__ else type(exc).__name__,
        )
        raise HTTPException(
            status_code=502,
            detail="The configured AI provider could not complete the request.",
        ) from exc

    conversation_id = request.conversation_id
    if request.save_history:
        conversation_id = save_exchange(
            conversation_id, mode, text, response, safety.urgent
        )
    return {
        "response": response,
        "urgent": safety.urgent,
        "offline": is_offline_mode(),
        "conversation_id": conversation_id,
    }


@router.post("/chat")
async def general_chat_endpoint(request: GeneralRequest):
    return await _answer(request, request.question, "general", check_general)


@router.post("/conDET")
async def check_symptoms_endpoint(request: SymptomsRequest):
    return await _answer(request, request.symptoms, "symptoms", check_symptoms)


@router.post("/conJARG")
async def check_jargon_endpoint(request: JargonRequest):
    return await _answer(request, request.jargon, "terminology", check_jargon)


@router.post("/conEX")
async def check_treatment_endpoint(request: TreatmentRequest):
    return await _answer(request, request.treatment, "treatment", check_treatment)
