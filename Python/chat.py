from typing import Optional

from .model import generate_response
from .phrasebook import format_communication_block
from .safety import evaluate_red_flags, get_disclaimer, normalize_language, redact_pii

SYSTEM_PROMPT = """You are conMED, a medical-literacy assistant.
Provide general, understandable health education and help users prepare questions for a qualified healthcare professional.
Never diagnose, estimate the user's likelihood of having a condition, prescribe medication, or tell users to start, stop, or change treatment or dosage.
Explain uncertainty and distinguish general information from decisions requiring a clinician who knows the user's circumstances.
If the user describes potentially urgent symptoms, tell them to contact local emergency services or seek urgent medical care now.
Use respectful, plain language. Do not invent references, credentials, or sources."""


def check_general(
    client,
    question: str,
    *,
    profile_summary: str = "",
    native_language: Optional[str] = "en",
    local_language: Optional[str] = "ja",
    country: Optional[str] = None,
) -> str:
    cleaned = redact_pii((question or "").strip())
    native = normalize_language(native_language)
    local = normalize_language(local_language)
    if len(cleaned) < 2:
        return f"Please enter a health-education question.\n\n{get_disclaimer(native)}"

    safety = evaluate_red_flags(cleaned, country=country)
    if client is None:
        body = (
            "The assistant is currently in offline mode and cannot generate a "
            "personalized explanation. Please consult a qualified healthcare "
            "professional for personal medical questions."
            f"\n\n{format_communication_block(native, local)}"
            f"\n\n{get_disclaimer(native)}"
        )
    else:
        safe_profile = redact_pii(profile_summary)
        prompt = cleaned if not safe_profile else f"Optional context: {safe_profile}\nQuestion: {cleaned}"
        body = generate_response(
            client,
            SYSTEM_PROMPT,
            prompt,
            native_language=native,
        )
        body = f"{body}\n\n{format_communication_block(native, local)}"

    if safety.urgent and safety.alert_banner:
        return f"{safety.alert_banner}\n\n{body}"
    return body
