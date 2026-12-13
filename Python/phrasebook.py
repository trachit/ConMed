from typing import Dict, List
from .safety import normalize_language

# Offline-ready questions to ask a clinician and phonetic pronunciation hints.
DOCTOR_PROMPTS: Dict[str, List[Dict[str, str]]] = {
    "en": [
        {
            "phrase": "Could you write down the name of this condition and explain it simply?",
            "pronunciation": "kood yoo rite down thuh naym uv this kuhn-DIH-shuhn",
            "purpose": "Ensures accurate spelling for translation and follow-up reading.",
        },
        {
            "phrase": "Which warning signs mean I should seek urgent care right away?",
            "pronunciation": "wich WAR-ning synz meen eye shood seek UR-juhnt kair rite uh-WAY",
            "purpose": "Clarifies safety-net thresholds before leaving the clinic.",
        },
    ],
    "ja": [
        {
            "phrase": "病名と薬の名前を紙に書いていただけますか？",
            "pronunciation": "byō-mei to kusuri no namae o kami ni kaite itadakemasu ka?",
            "purpose": "Helps verify exact kanji/katakana diagnosis and medication names.",
        },
        {
            "phrase": "どのような症状が出たら、すぐに受診すべきですか？",
            "pronunciation": "dono yō na shōjō ga detara, sugu ni jushin subeki desu ka?",
            "purpose": "Confirms urgent red-flag symptoms to watch for at home.",
        },
    ],
    "zh": [
        {
            "phrase": "请问可以把病名和药名写下来吗？",
            "pronunciation": "qǐng wèn kě yǐ bǎ bìng míng hé yào míng xiě xià lái ma?",
            "purpose": "Prevents confusion between similar-sounding medical terms.",
        },
        {
            "phrase": "出现哪些症状时需要马上去急诊？",
            "pronunciation": "chū xiàn nǎ xiē zhèng zhuàng shí xū yào mǎ shàng qù jí zhěn?",
            "purpose": "Establishes clear emergency return precautions.",
        },
    ],
    "ko": [
        {
            "phrase": "진단명과 약 이름을 종이에 적어 주실 수 있나요?",
            "pronunciation": "jin-dan-myeong-gwa yak i-reum-eul jong-i-e jeo-geo ju-sil su in-na-yo?",
            "purpose": "Gives exact Korean terms to review later in your native language.",
        },
        {
            "phrase": "어떤 증상이 나타나면 바로 응급실에 가야 하나요?",
            "pronunciation": "eo-tteon jeung-sang-i na-ta-na-myeon ba-ro eung-geup-sil-e ga-ya ha-na-yo?",
            "purpose": "Identifies urgent warning signs before going home.",
        },
    ],
    "vi": [
        {
            "phrase": "Bác sĩ có thể viết tên bệnh và tên thuốc ra giấy giúp tôi không?",
            "pronunciation": "bak see kaw tay vyet ten benh vah ten thuok za zay zoop toy khong?",
            "purpose": "Helps avoid mishearing tonal Vietnamese medical terms.",
        },
        {
            "phrase": "Khi nào tôi cần đi cấp cứu ngay?",
            "pronunciation": "khee now toy kan dee kap koo ngay?",
            "purpose": "Clarifies emergency warning signs.",
        },
    ],
}


def format_communication_block(native_language: str, local_language: str) -> str:
    native = normalize_language(native_language)
    local = normalize_language(local_language)
    prompts = DOCTOR_PROMPTS[local]
    lines = [
        f"Questions to ask your doctor (local language: {local}, native language: {native}):"
    ]
    for item in prompts:
        lines.append(
            f"- {item['phrase']} | Pronunciation: {item['pronunciation']} ({item['purpose']})"
        )
    return "\n".join(lines)


def get_offline_pack(native_language: str = "en", local_language: str = "ja") -> dict:
    native = normalize_language(native_language)
    local = normalize_language(local_language)
    return {
        "native_language": native,
        "local_language": local,
        "doctor_prompts": DOCTOR_PROMPTS[local],
        "native_reference_prompts": DOCTOR_PROMPTS[native],
    }
