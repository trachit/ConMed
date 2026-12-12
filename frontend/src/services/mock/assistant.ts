import type { AssistantMode, AssistantReply, Language } from "../../types";

const URGENT_PHRASES = [
  "chest pain",
  "trouble breathing",
  "can't breathe",
  "cannot breathe",
  "stroke",
  "severe bleeding",
  "unconscious",
  "overdose",
];

export async function createDemoReply(
  prompt: string,
  mode: AssistantMode,
  language: Language,
): Promise<AssistantReply> {
  await new Promise((resolve) => window.setTimeout(resolve, 650));

  const normalizedPrompt = prompt.toLocaleLowerCase();
  const urgent = URGENT_PHRASES.some((phrase) => normalizedPrompt.includes(phrase));
  const modeName: Record<AssistantMode, string> = {
    general: "general health information",
    symptoms: "symptom-related information",
    terminology: "medical terminology",
    treatment: "treatment information",
  };

  return {
    summary: `This is a local interface preview for ${modeName[mode]}.`,
    sections: [
      {
        title: "About this example",
        body: `Your question: “${prompt}”. No AI service is connected in this demo, so this text is not an interpretation of your situation.`,
      },
      {
        title: "Using health information",
        body: "General information cannot account for your full medical history. For personal decisions, discuss your questions with a qualified healthcare professional.",
      },
      {
        title: "Language preview",
        body:
          language === "en"
            ? "Demo replies are currently shown in English."
            : "The interface language is saved, but demo replies are currently shown in English.",
      },
    ],
    urgent,
    demo: true,
  };
}
