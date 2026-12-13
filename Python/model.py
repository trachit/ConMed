import os
from threading import Lock
from typing import Optional

from dotenv import load_dotenv

from .safety import get_disclaimer, normalize_language

load_dotenv()

_CLIENT = None
_CLIENT_LOCK = Lock()
_LANGUAGE_NAMES = {
    "en": "English",
    "ja": "Japanese",
    "zh": "Chinese",
    "ko": "Korean",
    "vi": "Vietnamese",
}


class ModelConfigurationError(Exception):
    """Raised when the selected inference provider is not configured."""


class ModelRequestError(Exception):
    """Raised when the model provider cannot return a usable response."""


def _api_key() -> Optional[str]:
    return os.getenv("GOOGLE_API_KEY") or os.getenv("GEMINI_API_KEY")


def get_provider_name() -> str:
    configured_provider = os.getenv("CONMED_PROVIDER")
    if configured_provider:
        return configured_provider.strip().lower()
    return "gemini" if _api_key() else "offline"


def is_offline_mode() -> bool:
    forced = os.getenv("CONMED_OFFLINE_MODE", "").strip().lower()
    return forced in {"1", "true", "yes"} or get_provider_name() == "offline"


def is_provider_configured() -> bool:
    if is_offline_mode():
        return True
    return get_provider_name() == "gemini" and bool(_api_key())


def get_client() -> Optional[object]:
    """Return a lazily created Gemini client, or no client in offline mode."""
    global _CLIENT
    if is_offline_mode():
        return None
    if get_provider_name() != "gemini":
        raise ModelConfigurationError(
            "Unsupported CONMED_PROVIDER. Set it to 'gemini' or 'offline'."
        )
    api_key = _api_key()
    if not api_key:
        raise ModelConfigurationError(
            "Gemini is selected but no API key is configured. Set GEMINI_API_KEY "
            "or GOOGLE_API_KEY on the server."
        )

    if _CLIENT is None:
        with _CLIENT_LOCK:
            if _CLIENT is None:
                try:
                    from google import genai
                    from google.genai import types
                except ImportError as exc:
                    raise ModelConfigurationError(
                        "The Google Gen AI SDK is not installed. Install the "
                        "google-genai dependency."
                    ) from exc
                _CLIENT = genai.Client(
                    api_key=api_key,
                    http_options=types.HttpOptions(api_version="v1"),
                )
    return _CLIENT


def generate_response(
    client,
    system_prompt: str,
    user_message: str,
    max_new_tokens: int = 1024,
    native_language: str = "en",
) -> str:
    """Generate an educational response with Gemini and append the disclaimer."""
    if client is None:
        raise ModelConfigurationError("No online model client is available.")

    language = _LANGUAGE_NAMES[normalize_language(native_language)]
    try:
        response = client.models.generate_content(
            model=os.getenv("GEMINI_MODEL", "gemini-3.8-flash"),
            contents=user_message,
            config={
                "system_instruction": f"{system_prompt}\nRespond in {language}.",
                "temperature": 0.2,
                "max_output_tokens": max_new_tokens,
            },
        )
        answer = (response.text or "").strip()
    except Exception as exc:
        raise ModelRequestError("Gemini failed to generate a response.") from exc

    if not answer:
        raise ModelRequestError("Gemini returned an empty response.")
    return f"{answer}\n\n{get_disclaimer(native_language)}"
