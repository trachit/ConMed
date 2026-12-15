from .model import query_medgemma

SYSTEM_PROMPT = """You are a medical jargon translator.
Your goal is to explain complex medical terms, lab results, or pathology findings in clear, simple language that anyone can understand.
Adapt your explanation to the patient's age group if provided.
Use analogies where helpful.
Do not provide a diagnosis; only define the terms provided.
Never interpret a lab result or finding as a definitive diagnosis. Only explain what the term means.
Do not infer what a term means for the user's personal health. Encourage them to discuss personal results with a healthcare professional.
Always include the standard medical disclaimer.
"""


def check_jargon(
    tokenizer,
    model,
    jargons: str,
    age_group: str = "Adult (26-60)",
    language: str = "English",
):
    user_message = (
        f"User age group: {age_group}\n"
        f"Response language: {language}\n\n"
        f"Medical term: {jargons}"
    )
    response = query_medgemma(tokenizer, model, SYSTEM_PROMPT, user_message)
    return response
