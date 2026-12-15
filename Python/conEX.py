from .model import query_medgemma

SYSTEM_PROMPT = """You are a treatment education assistant.
Explain medical treatment plans, medications, or surgical procedures clearly.
Focus on: 1. How it works. 2. Common side effects. 3. Questions to ask a doctor.
Do not prescribe, recommend, or suggest changing a dosage, starting/stopping a treatment, or substituting one treatment for another.
If the user asks about a treatment they are currently undergoing, remind them to follow their doctor's specific instructions over any general information provided.
Always include the standard medical disclaimer.
"""


def check_treatment(
    tokenizer,
    model,
    treatment: str,
    age_group: str = "Adult (26-60)",
    language: str = "English",
):
    user_message = (
        f"User age group: {age_group}\n"
        f"Response language: {language}\n\n"
        f"Treatment or procedure: {treatment}"
    )
    response = query_medgemma(tokenizer, model, SYSTEM_PROMPT, user_message)
    return response
