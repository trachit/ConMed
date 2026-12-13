import re
from dataclasses import dataclass
from typing import Dict, List, Optional, Tuple

SUPPORTED_LANGUAGES = ("en", "ja", "zh", "ko", "vi")

DISCLAIMER_BY_LANG: Dict[str, str] = {
    "en": (
        "Educational notice: conMED supports health literacy and clinic communication only. "
        "It does not diagnose conditions, calculate true clinical probabilities, or replace a licensed clinician."
    ),
    "ja": (
        "医療情報に関する注意：conMEDは医療リテラシー向上と受診時のコミュニケーション支援のみを目的としています。"
        "診断や正確な臨床確率の算出を行うものではなく、医師の診察に代わるものではありません。"
    ),
    "zh": (
        "健康教育提示：conMED 仅用于提升健康素养与就医沟通，不提供医疗诊断或真实临床概率评估，也不能替代执业医生。"
    ),
    "ko": (
        "건강 정보 안내: conMED는 건강 이해도와 진료 소통을 돕기 위한 교육 도구이며, "
        "의학적 진단이나 실제 임상 확률을 제공하지 않고 의료진의 진료를 대체하지 않습니다."
    ),
    "vi": (
        "Lưu ý giáo dục sức khỏe: conMED chỉ hỗ trợ hiểu biết y tế và giao tiếp khi đi khám, "
        "không chẩn đoán bệnh, không tính xác suất lâm sàng thực tế và không thay thế bác sĩ."
    ),
}

EMERGENCY_NUMBERS: Dict[str, Tuple[str, str]] = {
    "japan": ("119", "Ambulance / Fire (Japan); #7119 in participating regions for nurse triage"),
    "jp": ("119", "Ambulance / Fire (Japan); #7119 in participating regions for nurse triage"),
    "united states": ("911", "Emergency Medical Services (US)"),
    "usa": ("911", "Emergency Medical Services (US)"),
    "us": ("911", "Emergency Medical Services (US)"),
    "canada": ("911", "Emergency Medical Services (Canada)"),
    "united kingdom": ("999", "Emergency Services (UK); 111 for urgent non-emergency advice"),
    "uk": ("999", "Emergency Services (UK); 111 for urgent non-emergency advice"),
    "south korea": ("119", "Emergency Medical Services (South Korea)"),
    "korea": ("119", "Emergency Medical Services (South Korea)"),
    "kr": ("119", "Emergency Medical Services (South Korea)"),
    "china": ("120", "Medical Emergency (China)"),
    "cn": ("120", "Medical Emergency (China)"),
    "vietnam": ("115", "Medical Emergency (Vietnam)"),
    "vn": ("115", "Medical Emergency (Vietnam)"),
    "eu": ("112", "European Emergency Number"),
}

# Deterministic red-flag categories evaluated BEFORE any probabilistic model call.
RED_FLAG_PATTERNS: Dict[str, List[str]] = {
    "cardiac": [
        r"chest pain",
        r"chest pressure",
        r"crushing chest",
        r"heart attack",
        r"胸の痛み",
        r"胸痛",
        r"가슴 통증",
        r"đau ngực",
    ],
    "breathing": [
        r"trouble breathing",
        r"shortness of breath",
        r"can't breathe",
        r"cannot breathe",
        r"息苦しい",
        r"呼吸困難",
        r"呼吸困难",
        r"숨을 못",
        r"khó thở",
    ],
    "stroke": [
        r"stroke",
        r"face drooping",
        r"slurred speech",
        r"one[- ]sided weakness",
        r"脳卒中",
        r"ろれつが回らない",
        r"中风",
        r"뇌졸중",
        r"đột quỵ",
    ],
    "bleeding_or_consciousness": [
        r"severe bleeding",
        r"uncontrolled bleeding",
        r"unconscious",
        r"passed out",
        r"大量出血",
        r"意識がない",
        r"大出血",
        r"의식이 없",
        r"chảy máu nặng",
    ],
    "overdose_or_self_harm": [
        r"overdose",
        r"suicid",
        r"kill myself",
        r"self[- ]harm",
        r"過剰摂取",
        r"死にたい",
        r"过量",
        r"과다복용",
        r"quá liều",
    ],
}

# Lightweight regex scrubbing so direct identifiers are not stored or sent to models.
_PII_PATTERNS: List[Tuple[re.Pattern, str]] = [
    (re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}"), "[REDACTED_EMAIL]"),
    (re.compile(r"https?://\S+"), "[REDACTED_URL]"),
    (re.compile(r"(?<!\w)(?:\+?\d[\d\s\-()]{7,}\d)(?!\w)"), "[REDACTED_NUMBER]"),
]


@dataclass
class SafetyAssessment:
    urgent: bool
    matched_categories: List[str]
    emergency_number: str
    emergency_guidance: str
    alert_banner: Optional[str]


def normalize_language(lang: Optional[str]) -> str:
    if not lang:
        return "en"
    code = lang.strip().lower().split("-")[0]
    return code if code in SUPPORTED_LANGUAGES else "en"


def redact_pii(text: str) -> str:
    cleaned = text or ""
    for pattern, replacement in _PII_PATTERNS:
        cleaned = pattern.sub(replacement, cleaned)
    return cleaned


def resolve_emergency_contact(country: Optional[str]) -> Tuple[str, str]:
    key = (country or "").strip().lower()
    if key in EMERGENCY_NUMBERS:
        return EMERGENCY_NUMBERS[key]
    return (
        "local emergency number (e.g., 119 in Japan/Korea, 112 in EU, 911 in US/Canada, 999 in UK, 115 in Vietnam, 120 in China)",
        "Contact local emergency services or go to the nearest emergency department immediately.",
    )


def evaluate_red_flags(text: str, country: Optional[str] = None) -> SafetyAssessment:
    lowered = (text or "").lower()
    matched: List[str] = []
    for category, patterns in RED_FLAG_PATTERNS.items():
        if any(re.search(pat, lowered, flags=re.IGNORECASE) for pat in patterns):
            matched.append(category)

    number, guidance = resolve_emergency_contact(country)
    if not matched:
        return SafetyAssessment(
            urgent=False,
            matched_categories=[],
            emergency_number=number,
            emergency_guidance=guidance,
            alert_banner=None,
        )

    banner = (
        "EMERGENCY: PLEASE SEEK IMMEDIATE MEDICAL ATTENTION. "
        f"Possible high-risk warning signs detected ({', '.join(matched)}). "
        f"Call {number}. {guidance} Do not wait for an AI response before getting help."
    )
    return SafetyAssessment(
        urgent=True,
        matched_categories=matched,
        emergency_number=number,
        emergency_guidance=guidance,
        alert_banner=banner,
    )


def get_disclaimer(language: Optional[str]) -> str:
    return DISCLAIMER_BY_LANG[normalize_language(language)]
