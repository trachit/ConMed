"""
conASK - Conversational Condition Assistant
Provides context-aware responses about diagnosed conditions.
"""
from .model import query_medgemma

SYSTEM_PROMPT = """You are a conversational medical information assistant.
The user has a diagnosed condition and is asking follow-up questions.

Your role:
1. Provide clear, accurate information about the diagnosed condition
2. Explain medical concepts in accessible language adapted to the user's age group
3. Answer questions about symptoms, management, lifestyle, and what to expect
4. Always remind the user to follow their healthcare provider's specific instructions
5. Never suggest changing treatments, dosages, or stopping medications
6. Never provide a new diagnosis or contradict their existing diagnosis
7. Encourage the user to discuss any concerns with their healthcare team

Context you have:
- The user's diagnosed condition
- Their age group and language preference
- Previous conversation history (in order)

Format your responses clearly with sections when helpful.
Always include the standard medical disclaimer.
"""

EMERGENCY_KEYWORDS = [
    "chest pain", "heart attack", "stroke", "can't breathe", "difficulty breathing",
    "severe bleeding", "unconscious", "seizure", "overdose", "suicide", "self-harm",
    "anaphylaxis", "allergic reaction", "severe allergic", "can't breath",
    "shortness of breath", "difficulty breathing", "trouble breathing"
]

def check_emergency(text: str) -> bool:
    """Check if text contains emergency-related keywords."""
    text_lower = text.lower()
    return any(keyword in text_lower for keyword in EMERGENCY_KEYWORDS)


def build_context_prompt(
    condition: str,
    age_group: str,
    language: str,
    history: list,
    current_question: str,
) -> str:
    """Build the user message with full context."""
    parts = []

    # Condition context
    parts.append(f"Diagnosed Condition: {condition}")
    parts.append(f"User Age Group: {age_group}")
    parts.append(f"Response Language: {language}")
    parts.append("")

    # Conversation history
    if history:
        parts.append("Conversation History (oldest first):")
        for msg in history:
            role = msg.get("role", "user")
            content = msg.get("content", "")
            parts.append(f"  {role.capitalize()}: {content}")
        parts.append("")

    # Current question
    parts.append(f"Current Question: {current_question}")
    parts.append("")
    parts.append("Please provide a helpful, clear response. Remember to:")
    parts.append("- Not contradict the existing diagnosis")
    parts.append("- Not suggest treatment changes")
    parts.append("- Encourage consulting their healthcare provider")
    parts.append("- Adapt language to the age group")

    return "\n".join(parts)


def ask_condition(
    tokenizer,
    model,
    condition: str,
    question: str,
    history: list = None,
    age_group: str = "Adult (26-60)",
    language: str = "English",
) -> str:
    """
    Generate a context-aware response for conASK.

    Args:
        tokenizer: Model tokenizer
        model: Loaded model
        condition: The user's diagnosed condition
        question: The current question from the user
        history: Ordered list of previous messages (each with 'role' and 'content')
        age_group: User's age group for language adaptation
        language: Response language

    Returns:
        Model response with disclaimer
    """
    if not condition or not condition.strip():
        return "Please provide your diagnosed condition to get relevant information." + "\n\n" + DISCLAIMER_TEXT

    if not question or not question.strip():
        return "Please ask a question about your condition." + "\n\n" + DISCLAIMER_TEXT

    # Check for emergency keywords in the question
    emergency_notice = ""
    if check_emergency(question):
        emergency_notice = "EMERGENCY: PLEASE SEEK IMMEDIATE MEDICAL ATTENTION\n\n"

    # Build context-aware prompt
    context_prompt = build_context_prompt(condition, age_group, language, history or [], question)

    response = query_medgemma(tokenizer, model, SYSTEM_PROMPT, context_prompt)

    # Prepend emergency notice if detected
    if emergency_notice:
        # Remove the disclaimer from the response since we'll add it once
        if response.endswith("\n\n" + DISCLAIMER_TEXT):
            response = response[: -len("\n\n" + DISCLAIMER_TEXT)]
        response = emergency_notice + response + "\n\n" + DISCLAIMER_TEXT

    return response


# Import DISCLAIMER_TEXT from model
from .model import DISCLAIMER_TEXT