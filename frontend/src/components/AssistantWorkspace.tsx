import {
  ArrowUp,
  Check,
  Clipboard,
  MessageCircle,
  Plus,
  Trash2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { text } from "../localization/copy";
import type { AssistantMode, Conversation, Message, Profile } from "../types";

interface AssistantWorkspaceProps {
  conversations: Conversation[];
  activeConversation: Conversation | null;
  activeConversationId: string | null;
  profile: Profile;
  demoMode: boolean;
  loading: boolean;
  error: string | null;
  onSelectConversation: (id: string) => void;
  onNewConversation: () => void;
  onSend: (prompt: string, mode: AssistantMode) => Promise<void>;
  onClearConversation: (id: string) => void;
  onDeleteConversation: (id: string) => void;
}

const MODES: AssistantMode[] = ["general", "symptoms", "terminology", "treatment"];

export default function AssistantWorkspace({
  conversations,
  activeConversation,
  activeConversationId,
  profile,
  demoMode,
  loading,
  error,
  onSelectConversation,
  onNewConversation,
  onSend,
  onClearConversation,
  onDeleteConversation,
}: AssistantWorkspaceProps) {
  const [draft, setDraft] = useState("");
  const [mode, setMode] = useState<AssistantMode>(activeConversation?.mode ?? "general");
  const [lastPrompt, setLastPrompt] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMode(activeConversation?.mode ?? "general");
  }, [activeConversation?.id, activeConversation?.mode]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [activeConversation?.messages, loading]);

  async function submit(prompt = draft) {
    const clean = prompt.trim();
    if (!clean || loading) return;
    setLastPrompt(clean);
    setDraft("");
    await onSend(clean, mode);
  }

  async function copyMessage(message: Message) {
    const value = message.reply
      ? [message.reply.summary, ...message.reply.sections.map((section) => `${section.title}\n${section.body}`)].join("\n\n")
      : message.content;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(message.id);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      setCopiedId(null);
    }
  }

  return (
    <section className="assistant-layout" aria-label={text(profile.language, "assistant")}>
      <aside className="conversation-rail">
        <div className="rail-heading">
          <div>
            <p className="eyebrow">{text(profile.language, "history")}</p>
            <h2>{text(profile.language, "recent")}</h2>
          </div>
          <button className="icon-button" onClick={onNewConversation} aria-label={text(profile.language, "newChat")}>
            <Plus size={18} />
          </button>
        </div>
        <div className="conversation-list">
          {conversations.length === 0 ? (
            <p className="rail-empty">{text(profile.language, "emptyHistory")}</p>
          ) : conversations.map((conversation) => (
            <div className={`conversation-row ${conversation.id === activeConversationId ? "selected" : ""}`} key={conversation.id}>
              <button className="conversation-select" onClick={() => onSelectConversation(conversation.id)}>
                <MessageCircle size={16} />
                <span>
                  <strong>{conversation.title}</strong>
                  <small>{new Date(conversation.updatedAt).toLocaleDateString()}</small>
                </span>
              </button>
              <button
                className="conversation-delete"
                aria-label={`${text(profile.language, "delete")} ${conversation.title}`}
                title={text(profile.language, "delete")}
                onClick={() => onDeleteConversation(conversation.id)}
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
        <div className="rail-note">
          <span className="rail-note-mark">i</span>
          <p>{text(profile.language, demoMode ? "demoOnly" : "apiModeNote")}</p>
        </div>
      </aside>

      <div className="chat-panel">
        <header className="chat-header">
          <div className="chat-title-wrap">
            <div className="assistant-avatar"><MessageCircle size={18} /></div>
            <div>
              <h1>{activeConversation?.title ?? text(profile.language, "assistant")}</h1>
              <span className="chat-subtitle"><span className="status-dot" /> {text(profile.language, demoMode ? "demo" : "apiMode")}</span>
            </div>
          </div>
          <div className="chat-header-actions">
            <label className="sr-only" htmlFor="assistant-mode">{text(profile.language, "selectTopic")}</label>
            <select id="assistant-mode" value={mode} onChange={(event) => setMode(event.target.value as AssistantMode)}>
              {MODES.map((value) => <option value={value} key={value}>{text(profile.language, value)}</option>)}
            </select>
            {activeConversation && (
              <button
                className="icon-button"
                onClick={() => onClearConversation(activeConversation.id)}
                aria-label={text(profile.language, "clearConversation")}
                title={text(profile.language, "clearConversation")}
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
        </header>

        <div className="message-scroll" aria-live="polite">
          {activeConversation?.messages.length ? (
            <div className="message-thread">
              {activeConversation.messages.map((message) => (
                <MessageBubble
                  key={message.id}
                  message={message}
                  language={profile.language}
                  copied={copiedId === message.id}
                  onCopy={() => void copyMessage(message)}
                />
              ))}
              {loading && (
                <div className="message-line assistant-line">
                  <div className="assistant-avatar small"><MessageCircle size={15} /></div>
                  <div className="typing-bubble" role="status" aria-label={text(profile.language, "loading")}>
                    <span /><span /><span />
                  </div>
                </div>
              )}
              {error && (
                <div className="inline-error" role="alert">
                  <p>{error}</p>
                  <button className="button button-quiet" onClick={() => void submit(lastPrompt)} disabled={loading}>
                    {text(profile.language, "retry")}
                  </button>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          ) : (
            <div className="chat-empty-state">
              <div className="empty-orbit"><MessageCircle size={24} /></div>
              <p className="eyebrow">{text(profile.language, "assistant")}</p>
              <h2>{text(profile.language, "welcomeAssistant")}</h2>
              <p>{text(profile.language, "noMessages")}</p>
              <div className="suggestion-row">
                {["What does a medical term mean?", "Questions to ask about a treatment"].map((suggestion) => (
                  <button className="suggestion-chip" key={suggestion} onClick={() => void submit(suggestion)} disabled={loading}>
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="composer-wrap">
          <div className="safety-strip">
            <span className="safety-icon">i</span>
            <span>{text(profile.language, "disclaimer")}</span>
          </div>
          <div className="composer">
            <textarea
              value={draft}
              onChange={(event) => {
                setDraft(event.target.value);
                event.currentTarget.style.height = "auto";
                event.currentTarget.style.height = `${Math.min(event.currentTarget.scrollHeight, 180)}px`;
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void submit();
                }
              }}
              placeholder={text(profile.language, "askPlaceholder")}
              rows={1}
              aria-label={text(profile.language, "askPlaceholder")}
              disabled={loading}
            />
            <button className="send-button" onClick={() => void submit()} disabled={!draft.trim() || loading} aria-label={text(profile.language, "send")}>
              <ArrowUp size={19} />
            </button>
          </div>
          <div className="composer-footer">
            <span>{text(profile.language, demoMode ? "composerNote" : "apiModeNote")}</span>
            <span>Enter ↵ · Shift + Enter for a new line</span>
          </div>
        </div>
      </div>
    </section>
  );
}

function MessageBubble({
  message,
  language,
  copied,
  onCopy,
}: {
  message: Message;
  language: Profile["language"];
  copied: boolean;
  onCopy: () => void;
}) {
  if (message.role === "user") {
    return (
      <div className="message-line user-line">
        <div className="user-bubble">{message.content}</div>
      </div>
    );
  }

  const reply = message.reply;
  return (
    <div className="message-line assistant-line">
      <div className="assistant-avatar small"><MessageCircle size={15} /></div>
      <article className="assistant-message">
        {reply?.demo && <div className="demo-banner">{text(language, "demoLabel")}</div>}
        <p className="assistant-summary">{reply?.summary ?? message.content}</p>
        {reply?.urgent && (
          <div className="urgent-notice" role="alert">
            <strong>{text(language, "emergencyTitle")}</strong>
            <p>{text(language, "emergencyBody")}</p>
          </div>
        )}
        {reply?.sections.map((section) => (
          <section className="answer-section" key={section.title}>
            <h3>{section.title}</h3>
            <p>{section.body}</p>
          </section>
        ))}
        <div className="assistant-message-actions">
          <button className="text-action" onClick={onCopy}>
            {copied ? <Check size={14} /> : <Clipboard size={14} />}
            {copied ? text(language, "copied") : text(language, "copy")}
          </button>
        </div>
      </article>
    </div>
  );
}
