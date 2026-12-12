import type { AssistantMode, AssistantReply, Language } from "../types";
import { requestAssistant } from "./api/client";
import { createDemoReply } from "./mock/assistant";

export const isMockMode = import.meta.env.VITE_USE_MOCKS !== "false";

export async function getAssistantReply(
  prompt: string,
  mode: AssistantMode,
  language: Language,
): Promise<AssistantReply> {
  if (isMockMode) return createDemoReply(prompt, mode, language);

  const response = await requestAssistant(mode, prompt);
  return {
    summary: response,
    sections: [],
    urgent: false,
    demo: false,
  };
}
