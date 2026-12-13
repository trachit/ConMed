from typing import Optional
from .model import generate_response
from .phrasebook import format_communication_block
from .safety import evaluate_red_flags, get_disclaimer, normalize_language, redact_pii

SYSTEM_PROMPT = """You are a medical literacy and symptom-preparation assistant for international patients.
Ethical and calibration rules:
1. Explain symptom terminology and general educational context without diagnosing or assigning probabilities.
2. Explain uncertainty and the limits of general information.
3. Avoid demographic stereotypes or assumptions based on nationality or language.
4. Never prescribe medication, recommend changing a dose, or claim certainty.
5. If symptoms are vague, suggest details the user may want to share with a clinician.
6. If the user describes an emergency warning sign, advise them to seek emergency care immediately.
"""


def _offline_symptom_response(cleaned: str, native: str, local: str) -> str:
    return (
        "Offline educational response (not a diagnosis):\n"
        f"- Reported description: {cleaned}\n"
        "- This offline response cannot assess what may be causing your symptoms.\n"
        "- Helpful details to note for your visit: when symptoms started, how they have changed, and any other concerns you want to discuss.\n\n"
        f"{format_communication_block(native, local)}\n\n"
        f"{get_disclaimer(native)}"
    )


def check_symptoms(
    client,
    symptoms: str,
    *,
    profile_summary: str = "",
    native_language: Optional[str] = "en",
    local_language: Optional[str] = "ja",
    country: Optional[str] = None,
) -> str:
    cleaned = redact_pii((symptoms or "").strip())
    native = normalize_language(native_language)
    local = normalize_language(local_language)

    if len(cleaned) < 5:
        return (
            "Please share a brief description of your symptoms (what you feel and how long it has lasted).\n\n"
            f"{get_disclaimer(native)}"
        )

    # Deterministic red-flag check always runs BEFORE any LLM call.
    safety = evaluate_red_flags(cleaned, country=country)
    if client is None:
        body = _offline_symptom_response(cleaned, native, local)
    else:
        prompt = cleaned if not profile_summary else f"Survey context: {redact_pii(profile_summary)}\nSymptoms: {cleaned}"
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
