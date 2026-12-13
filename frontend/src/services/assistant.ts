import type { AssistantMode, AssistantReply, Profile } from "../types";
import { requestAssistant } from "./api/client";
import { createDemoReply } from "./mock/assistant";

export const isMockMode = import.meta.env.VITE_USE_MOCKS !== "false";

export async function getAssistantReply(
  prompt: string,
  mode: AssistantMode,
  profile: Profile,
): Promise<AssistantReply> {
  if (isMockMode) return createDemoReply(prompt, mode, profile.language);

  const response = await requestAssistant(mode, prompt, profile);
  return {
    summary: response.response,
    sections: [],
    urgent: response.urgent ?? false,
    demo: false,
  };
}
