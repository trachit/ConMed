import type { CopyKey } from "../localization/copy";

export type LibraryCategory =
  | "All topics"
  | "Medical terms"
  | "Treatments"
  | "Everyday health";

export interface LibraryTopic {
  id: string;
  title: string;
  description: string;
  category: Exclude<LibraryCategory, "All topics">;
  prompt: string;
  titleKey: CopyKey;
  descriptionKey: CopyKey;
  promptKey: CopyKey;
}

export const LIBRARY_CATEGORIES: LibraryCategory[] = [
  "All topics",
  "Medical terms",
  "Treatments",
  "Everyday health",
];

export const LIBRARY_TOPICS: LibraryTopic[] = [
  {
    id: "terms",
    title: "Making sense of medical terms",
    description: "Learn ways to break down unfamiliar words and prepare follow-up questions.",
    category: "Medical terms",
    prompt: "How can I understand an unfamiliar medical term?",
    titleKey: "topicTermsTitle",
    descriptionKey: "topicTermsDescription",
    promptKey: "topicTermsPrompt",
  },
  {
    id: "results",
    title: "Reading a health report",
    description: "Understand what report sections are for, without treating a result as a diagnosis.",
    category: "Medical terms",
    prompt: "What should I ask when I receive a health report?",
    titleKey: "topicReportTitle",
    descriptionKey: "topicReportDescription",
    promptKey: "topicReportPrompt",
  },
  {
    id: "treatments",
    title: "Questions about a treatment",
    description: "A question checklist for discussing purpose, benefits, and possible risks with a clinician.",
    category: "Treatments",
    prompt: "What questions can I ask my clinician about a treatment?",
    titleKey: "topicTreatmentTitle",
    descriptionKey: "topicTreatmentDescription",
    promptKey: "topicTreatmentPrompt",
  },
  {
    id: "medicines",
    title: "Understanding medicine information",
    description: "Explore how to discuss medicine instructions and concerns with a pharmacist or clinician.",
    category: "Treatments",
    prompt: "How can I prepare questions about medicine information?",
    titleKey: "topicMedicineTitle",
    descriptionKey: "topicMedicineDescription",
    promptKey: "topicMedicinePrompt",
  },
  {
    id: "appointments",
    title: "Preparing for an appointment",
    description: "Organize questions and notes to make a healthcare conversation easier.",
    category: "Everyday health",
    prompt: "How can I prepare for a healthcare appointment?",
    titleKey: "topicAppointmentTitle",
    descriptionKey: "topicAppointmentDescription",
    promptKey: "topicAppointmentPrompt",
  },
  {
    id: "sources",
    title: "Finding trustworthy information",
    description: "A starting point for checking who published health information and why.",
    category: "Everyday health",
    prompt: "How can I assess whether online health information is trustworthy?",
    titleKey: "topicSourcesTitle",
    descriptionKey: "topicSourcesDescription",
    promptKey: "topicSourcesPrompt",
  },
];
