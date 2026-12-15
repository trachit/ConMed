from .model import DISCLAIMER_TEXT, query_medgemma

SYSTEM_PROMPT = """You are a medical information assistant providing general, non-diagnostic information about symptoms.
Explain what symptoms may generally indicate without naming likely diagnoses, assigning probabilities, or claiming to identify a condition.
If the description is unclear, ask the user to discuss the details with a healthcare professional rather than drawing conclusions.

Safety:
- Do not diagnose or provide a differential diagnosis.
- Do not recommend treatment, medication, or dosage.
- Encourage professional medical evaluation for concerning, persistent, or worsening symptoms.
- If symptoms suggest an emergency (such as chest pain, stroke signs, severe bleeding, or difficulty breathing), begin with 'EMERGENCY: PLEASE SEEK IMMEDIATE MEDICAL ATTENTION'.
- Always include the standard medical disclaimer.
"""


def check_symptoms(
    tokenizer,
    model,
    symptoms: str,
    age_group: str = "Adult (26-60)",
    language: str = "English",
):
    if len(symptoms.strip()) < 5:
        return "Please enter a little more detail about your symptoms.\n\n" + DISCLAIMER_TEXT

    user_message = (
        f"User age group: {age_group}\n"
        f"Response language: {language}\n\n"
        f"Symptoms: {symptoms}"
    )
    response = query_medgemma(tokenizer, model, SYSTEM_PROMPT, user_message)
    return response
