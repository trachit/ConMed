from typing import Optional
from .model import generate_response
from .phrasebook import format_communication_block
from .safety import evaluate_red_flags, get_disclaimer, normalize_language, redact_pii

SYSTEM_PROMPT = """You are a treatment education assistant for international patients.
Focus on:
1. General purpose and how the treatment/care plan works.
2. Common vs. urgent side effects to discuss with a clinician or pharmacist.
3. Clarifying questions tailored to the user's survey context.
Never advise starting, stopping, or changing a medication dose. Always defer to the prescribing clinician.
"""


def _offline_treatment_response(cleaned: str, profile_summary: str, native: str, local: str) -> str:
    context_note = f"Using your survey context: {profile_summary}." if profile_summary else "No personal survey details were attached."
    return (
        f"Treatment & Diagnosis Q&A Guide for: {cleaned}\n"
        f"- Context: {context_note}\n"
        "- Safe use reminder: never adjust doses or stop prescribed therapy based on an app. Ask your pharmacist about interactions with other medicines or supplements.\n\n"
        f"{format_communication_block(native, local)}\n\n"
        f"{get_disclaimer(native)}"
    )


def check_treatment(
    client,
    treatment: str,
    *,
    profile_summary: str = "",
    native_language: Optional[str] = "en",
    local_language: Optional[str] = "ja",
    country: Optional[str] = None,
) -> str:
    cleaned = redact_pii((treatment or "").strip())
    native = normalize_language(native_language)
    local = normalize_language(local_language)
    safe_profile = redact_pii(profile_summary)

    safety = evaluate_red_flags(cleaned, country=country)
    if client is None:
        body = _offline_treatment_response(cleaned, safe_profile, native, local)
    else:
        prompt = cleaned if not safe_profile else f"Survey context: {safe_profile}\nQuestion: {cleaned}"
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
