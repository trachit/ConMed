from typing import Optional
from .model import generate_response
from .phrasebook import format_communication_block
from .safety import evaluate_red_flags, get_disclaimer, normalize_language, redact_pii

SYSTEM_PROMPT = """You are a medical jargon translator helping international patients understand diagnoses and lab terms.
1. Explain the term in plain, respectful language adapted to the user's age group and background if provided.
2. Offer one concrete everyday analogy.
3. Never interpret an isolated term or lab value as a definitive personal diagnosis.
4. Provide practical questions to clarify meaning with the ordering clinician.
"""


def _offline_jargon_response(cleaned: str, profile_summary: str, native: str, local: str) -> str:
    context_note = f"Tailored using your saved context: {profile_summary}." if profile_summary else "No personal survey details were attached."
    return (
        f"Plain-Language Term Guide for: {cleaned}\n"
        f"- Context: {context_note}\n"
        "- How to read medical terms: clinicians often combine Latin/Greek roots describing location, inflammation ('-itis'), or measurement levels. A term alone does not determine severity without your exam and full chart.\n\n"
        f"{format_communication_block(native, local)}\n\n"
        f"{get_disclaimer(native)}"
    )


def check_jargon(
    client,
    jargons: str,
    *,
    profile_summary: str = "",
    native_language: Optional[str] = "en",
    local_language: Optional[str] = "ja",
    country: Optional[str] = None,
) -> str:
    cleaned = redact_pii((jargons or "").strip())
    native = normalize_language(native_language)
    local = normalize_language(local_language)
    safe_profile = redact_pii(profile_summary)

    safety = evaluate_red_flags(cleaned, country=country)
    if client is None:
        body = _offline_jargon_response(cleaned, safe_profile, native, local)
    else:
        prompt = cleaned if not safe_profile else f"Survey context: {safe_profile}\nTerm or diagnosis: {cleaned}"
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
