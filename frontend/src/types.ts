export type Language = "en" | "ja" | "zh" | "ko" | "vi";
export type Page = "dashboard" | "assistant" | "library" | "history" | "profile";
export type AssistantMode = "general" | "symptoms" | "terminology" | "treatment";
export type MessageRole = "user" | "assistant";

export interface Profile {
  ageGroup: string;
  country: string;
  conditions: string[];
  medications: string[];
  interests: string;
  language: Language;
}

export interface AssistantReply {
  summary: string;
  sections: Array<{ title: string; body: string }>;
  urgent: boolean;
  demo: boolean;
}

export interface Message {
  id: string;
  role: MessageRole;
  content: string;
  createdAt: string;
  reply?: AssistantReply;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  mode: AssistantMode;
  messages: Message[];
}

export const EMPTY_PROFILE: Profile = {
  ageGroup: "",
  country: "",
  conditions: [],
  medications: [],
  interests: "",
  language: "en",
};
