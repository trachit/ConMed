import { Globe2, PanelLeftOpen } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import AssistantWorkspace from "./components/AssistantWorkspace";
import Dashboard from "./components/Dashboard";
import History from "./components/History";
import Library from "./components/Library";
import Onboarding from "./components/Onboarding";
import Preferences from "./components/Preferences";
import Sidebar from "./components/Sidebar";
import Welcome from "./components/Welcome";
import { languageNames, text } from "./localization/copy";
import { getAssistantReply, isMockMode } from "./services/assistant";
import { checkApiHealth, type ApiConnectionStatus } from "./services/api/client";
import { readStorage, writeStorage } from "./services/storage";
import type { AssistantMode, Conversation, Language, Message, Page, Profile } from "./types";
import { EMPTY_PROFILE } from "./types";

const PROFILE_KEY = "conmed.profile.v1";
const CONVERSATIONS_KEY = "conmed.conversations.v1";
const SETUP_KEY = "conmed.setup-complete.v1";
const LEGACY_STORAGE_KEYS = [
  "surveyData",
  "selectedLanguage",
  "symptomsHistory",
  "explanationsHistory",
  "conAskSession",
  "conAskHistoryLog",
];
const PAGE_LABEL: Record<Page, Parameters<typeof text>[1]> = {
  dashboard: "dashboard",
  assistant: "assistant",
  library: "library",
  history: "history",
  profile: "profile",
};

function isProfile(value: unknown): value is Profile {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<Profile>;
  return (
    typeof candidate.language === "string" &&
    Object.hasOwn(languageNames, candidate.language) &&
    typeof candidate.ageGroup === "string" &&
    typeof candidate.country === "string" &&
    typeof candidate.interests === "string" &&
    Array.isArray(candidate.conditions) &&
    candidate.conditions.every((item) => typeof item === "string") &&
    Array.isArray(candidate.medications) &&
    candidate.medications.every((item) => typeof item === "string")
  );
}

function readConversations(): Conversation[] {
  const saved = readStorage<unknown>(CONVERSATIONS_KEY, []);
  if (!Array.isArray(saved)) return [];
  return saved.filter((value): value is Conversation => {
    if (!value || typeof value !== "object") return false;
    const candidate = value as Partial<Conversation>;
    return (
      typeof candidate.id === "string" &&
      typeof candidate.title === "string" &&
      typeof candidate.createdAt === "string" &&
      typeof candidate.updatedAt === "string" &&
      Array.isArray(candidate.messages)
    );
  });
}

function readInitialProfile(): Profile {
  const saved = readStorage<unknown>(PROFILE_KEY, null);
  if (isProfile(saved)) return saved;

  const legacy = readStorage<Partial<Profile>>("surveyData", {});
  const oldLanguage = readStorage<string>("selectedLanguage", "English");
  const language = ({
    English: "en",
    Japanese: "ja",
    Chinese: "zh",
    Korean: "ko",
    Vietnamese: "vi",
  } as Record<string, Language>)[oldLanguage] ?? "en";
  return {
    ageGroup: typeof legacy.ageGroup === "string" ? legacy.ageGroup : "",
    country: typeof legacy.country === "string" ? legacy.country : "",
    conditions: Array.isArray(legacy.conditions) ? legacy.conditions.filter((item): item is string => typeof item === "string") : [],
    medications: Array.isArray(legacy.medications) ? legacy.medications.filter((item): item is string => typeof item === "string") : [],
    interests: typeof legacy.interests === "string" ? legacy.interests : "",
    language,
  };
}

function hasLegacyProfile(): boolean {
  const legacy = readStorage<unknown>("surveyData", null);
  if (!legacy || typeof legacy !== "object") return false;
  const profile = legacy as Partial<Profile>;
  return (
    typeof profile.ageGroup === "string" ||
    typeof profile.country === "string" ||
    Array.isArray(profile.conditions) ||
    Array.isArray(profile.medications) ||
    typeof profile.interests === "string"
  );
}

function makeId(): string {
  return crypto.randomUUID();
}

function emptyConversation(mode: AssistantMode = "general", language: Language = "en"): Conversation {
  const now = new Date().toISOString();
  return {
    id: makeId(),
    title: text(language, "conversationTitle"),
    createdAt: now,
    updatedAt: now,
    mode,
    messages: [],
  };
}

export default function App() {
  const [profile, setProfile] = useState<Profile>(readInitialProfile);
  const [conversations, setConversations] = useState<Conversation[]>(readConversations);
  const [setupComplete, setSetupComplete] = useState(() =>
    readStorage<boolean>(SETUP_KEY, false) || hasLegacyProfile(),
  );
  const [page, setPage] = useState<"welcome" | "onboarding" | Page>(() =>
    readStorage<boolean>(SETUP_KEY, false) || hasLegacyProfile() ? "dashboard" : "welcome",
  );
  const [activeConversationId, setActiveConversationId] = useState<string | null>(() =>
    readConversations()[0]?.id ?? null,
  );
  const [pendingConversationId, setPendingConversationId] = useState<string | null>(null);
  const [requestError, setRequestError] = useState<{ id: string; message: string } | null>(null);
  const [storageError, setStorageError] = useState(false);
  const [apiStatus, setApiStatus] = useState<ApiConnectionStatus | "checking">("checking");

  const activeConversation = useMemo(
    () => conversations.find((conversation) => conversation.id === activeConversationId) ?? null,
    [activeConversationId, conversations],
  );
  const loading = pendingConversationId !== null && pendingConversationId === activeConversationId;
  const error = requestError?.id === activeConversationId ? requestError.message : null;

  useEffect(() => {
    document.documentElement.lang = profile.language;
  }, [profile.language]);

  useEffect(() => {
    if (isMockMode || !setupComplete) return;

    let active = true;
    let interval: number;
    const refreshStatus = async () => {
      const status = await checkApiHealth();
      if (active) setApiStatus(status);
    };

    void refreshStatus();
    interval = window.setInterval(() => void refreshStatus(), 30_000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [setupComplete]);

  useEffect(() => {
    try {
      writeStorage(CONVERSATIONS_KEY, conversations);
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }, [conversations]);

  useEffect(() => {
    if (!setupComplete) return;
    try {
      writeStorage(PROFILE_KEY, profile);
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }, [profile, setupComplete]);

  function completeOnboarding(nextProfile: Profile) {
    setProfile(nextProfile);
    setSetupComplete(true);
    setPage("dashboard");
    try {
      writeStorage(PROFILE_KEY, nextProfile);
      writeStorage(SETUP_KEY, true);
    } catch {
      setStorageError(true);
    }
  }

  function createConversation(): string {
    const conversation = emptyConversation("general", profile.language);
    setConversations((current) => [conversation, ...current]);
    setActiveConversationId(conversation.id);
    setRequestError(null);
    setPage("assistant");
    return conversation.id;
  }

  async function sendMessage(prompt: string, mode: AssistantMode, startNew = false) {
    const clean = prompt.trim();
    if (!clean || pendingConversationId) return;

    const existing = !startNew
      ? conversations.find((conversation) => conversation.id === activeConversationId)
      : undefined;
    const base = existing ?? emptyConversation(mode, profile.language);
    const userMessage: Message = {
      id: makeId(),
      role: "user",
      content: clean,
      createdAt: new Date().toISOString(),
    };
    const updated: Conversation = {
      ...base,
      title: base.messages.length === 0
        ? (clean.length > 42 ? `${clean.slice(0, 42).trim()}…` : clean)
        : base.title,
      mode,
      updatedAt: userMessage.createdAt,
      messages: [...base.messages, userMessage],
    };

    setConversations((current) => [
      updated,
      ...current.filter((conversation) => conversation.id !== updated.id),
    ]);
    setActiveConversationId(updated.id);
    setPage("assistant");
    setPendingConversationId(updated.id);
    setRequestError(null);

    try {
      const reply = await getAssistantReply(clean, mode, profile);
      const assistantMessage: Message = {
        id: makeId(),
        role: "assistant",
        content: reply.summary,
        reply,
        createdAt: new Date().toISOString(),
      };
      setConversations((current) =>
        current.map((conversation) =>
          conversation.id === updated.id
            ? {
                ...conversation,
                updatedAt: assistantMessage.createdAt,
                messages: [...conversation.messages, assistantMessage],
              }
            : conversation,
        ),
      );
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : text(profile.language, "error");
      setRequestError({ id: updated.id, message });
    } finally {
      setPendingConversationId(null);
    }
  }

  function deleteConversation(id: string) {
    if (!window.confirm(`${text(profile.language, "delete")} “${conversations.find((item) => item.id === id)?.title ?? ""}”?`)) return;
    setConversations((current) => current.filter((conversation) => conversation.id !== id));
    if (activeConversationId === id) setActiveConversationId(null);
  }

  function clearConversation(id: string) {
    if (!window.confirm(text(profile.language, "confirmClear"))) return;
    setConversations((current) =>
      current.map((conversation) =>
        conversation.id === id
          ? { ...conversation, title: text(profile.language, "conversationTitle"), messages: [], updatedAt: new Date().toISOString() }
          : conversation,
      ),
    );
    setRequestError(null);
  }

  function clearAllData() {
    if (!window.confirm(text(profile.language, "clearDataConfirm"))) return;
    try {
      localStorage.removeItem(PROFILE_KEY);
      localStorage.removeItem(CONVERSATIONS_KEY);
      localStorage.removeItem(SETUP_KEY);
      LEGACY_STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
    setProfile(EMPTY_PROFILE);
    setConversations([]);
    setActiveConversationId(null);
    setSetupComplete(false);
    setPage("welcome");
  }

  function openConversation(id: string) {
    setActiveConversationId(id);
    setPage("assistant");
  }

  if (page === "welcome") {
    return (
      <Welcome
        profile={profile}
        onGetStarted={() => setPage("onboarding")}
        onLanguageChange={(language) => setProfile((current) => ({ ...current, language }))}
      />
    );
  }
  if (page === "onboarding") {
    return <Onboarding initialProfile={profile} onComplete={completeOnboarding} />;
  }

  return (
    <div className="app-shell">
      <Sidebar
        activePage={page}
        profile={profile}
        demoMode={isMockMode}
        apiStatus={apiStatus}
        onNavigate={setPage}
        onNewConversation={createConversation}
      />
      <div className="app-main">
        <header className="app-topbar">
          <div className="mobile-brand">
            <span className="brand-mark"><PanelLeftOpen size={17} /></span>
            <span>conMED<span className="brand-period">.</span></span>
          </div>
          <div className="breadcrumb"><span>{text(profile.language, "dashboard")}</span><b>/</b><strong>{text(profile.language, PAGE_LABEL[page])}</strong></div>
          <div className="topbar-actions">
            {storageError && <span className="storage-warning" role="status">{text(profile.language, "storageError")}</span>}
            <label className="language-control">
              <Globe2 size={16} />
              <span className="sr-only">{text(profile.language, "language")}</span>
              <select value={profile.language} onChange={(event) => setProfile((current) => ({ ...current, language: event.target.value as Language }))}>
                {(Object.entries(languageNames) as Array<[Language, string]>).map(([code, name]) => <option value={code} key={code}>{name}</option>)}
              </select>
            </label>
            <button className="profile-button" onClick={() => setPage("profile")} aria-label={text(profile.language, "profile")}>
              <span className="profile-initial">C</span>
            </button>
          </div>
        </header>

        {page === "dashboard" && (
          <Dashboard
            profile={profile}
            demoMode={isMockMode}
            conversations={conversations}
            onNewConversation={createConversation}
            onAsk={(prompt) => void sendMessage(prompt, "general", true)}
            onOpenLibrary={() => setPage("library")}
            onOpenConversation={openConversation}
          />
        )}
        {page === "assistant" && (
          <AssistantWorkspace
            conversations={conversations}
            activeConversation={activeConversation}
            activeConversationId={activeConversationId}
            profile={profile}
            demoMode={isMockMode}
            loading={loading}
            error={error}
            onSelectConversation={setActiveConversationId}
            onNewConversation={createConversation}
            onSend={(prompt, mode) => sendMessage(prompt, mode)}
            onClearConversation={clearConversation}
            onDeleteConversation={deleteConversation}
          />
        )}
        {page === "library" && (
          <Library profile={profile} onAsk={(prompt) => void sendMessage(prompt, "general", true)} />
        )}
        {page === "history" && (
          <History profile={profile} conversations={conversations} onOpen={openConversation} onDelete={deleteConversation} />
        )}
        {page === "profile" && (
          <Preferences profile={profile} onChange={setProfile} onClearData={clearAllData} />
        )}
      </div>
    </div>
  );
}
