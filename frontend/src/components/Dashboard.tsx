import { ArrowRight, BookOpen, MessageCircle, ShieldCheck, Sparkles } from "lucide-react";
import { text, type CopyKey } from "../localization/copy";
import type { Conversation, Profile } from "../types";

interface DashboardProps {
  profile: Profile;
  demoMode: boolean;
  conversations: Conversation[];
  onNewConversation: () => void;
  onAsk: (prompt: string) => void;
  onOpenLibrary: () => void;
  onOpenConversation: (id: string) => void;
}

const QUICK_TOPICS = [
  { titleKey: "quickTermTitle", promptKey: "topicTermsPrompt" },
  { titleKey: "quickTreatmentTitle", promptKey: "topicTreatmentPrompt" },
  { titleKey: "quickAppointmentTitle", promptKey: "topicAppointmentPrompt" },
] satisfies Array<{ titleKey: CopyKey; promptKey: CopyKey }>;

export default function Dashboard({
  profile,
  demoMode,
  conversations,
  onNewConversation,
  onAsk,
  onOpenLibrary,
  onOpenConversation,
}: DashboardProps) {
  const recent = [...conversations].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 3);

  return (
    <section className="page-content dashboard-content">
      <header className="dashboard-welcome">
        <div>
          <p className="eyebrow">{text(profile.language, "dashboard")}</p>
          <h1>{text(profile.language, "welcomeTitle")}</h1>
          <p>{text(profile.language, "dashboardIntro")}</p>
        </div>
        <div className="welcome-illustration" aria-hidden="true">
          <div className="illustration-ring ring-one" />
          <div className="illustration-ring ring-two" />
          <div className="illustration-center"><Sparkles size={25} /></div>
          <span className="illustration-dot dot-one" />
          <span className="illustration-dot dot-two" />
        </div>
      </header>

      <button className="question-launcher" onClick={onNewConversation}>
        <span className="launcher-icon"><MessageCircle size={20} /></span>
        <span className="launcher-copy">
          <strong>{text(profile.language, "askPlaceholder")}</strong>
          <small>{demoMode ? text(profile.language, "questionLauncherNote") : text(profile.language, "apiModeNote")}</small>
        </span>
        <span className="launcher-action"><ArrowRight size={18} /></span>
      </button>

      <div className="dashboard-columns">
        <section className="content-block">
          <div className="section-heading">
            <div>
              <p className="eyebrow">{text(profile.language, "suggested")}</p>
              <h2>{text(profile.language, "selectTopic")}</h2>
            </div>
            <button className="text-link" onClick={onOpenLibrary}>{text(profile.language, "viewAll")} <ArrowRight size={15} /></button>
          </div>
          <div className="topic-list">
            {QUICK_TOPICS.map((topic, index) => (
              <button className="topic-row" onClick={() => onAsk(text(profile.language, topic.promptKey))} key={topic.titleKey}>
                <span className={`topic-number tint-${index}`}>0{index + 1}</span>
                <span className="topic-copy">
                  <strong>{text(profile.language, topic.titleKey)}</strong>
                  <small>{text(profile.language, topic.promptKey)}</small>
                </span>
                <ArrowRight size={17} />
              </button>
            ))}
          </div>
        </section>

        <section className="content-block recent-block">
          <div className="section-heading">
            <div>
              <p className="eyebrow">{text(profile.language, "history")}</p>
              <h2>{text(profile.language, "recent")}</h2>
            </div>
          </div>
          {recent.length ? (
            <div className="recent-list">
              {recent.map((conversation) => (
                <button className="recent-item" key={conversation.id} onClick={() => onOpenConversation(conversation.id)}>
                  <span className="recent-icon"><MessageCircle size={16} /></span>
                  <span className="recent-copy">
                    <strong>{conversation.title}</strong>
                    <small>{new Date(conversation.updatedAt).toLocaleDateString()}</small>
                  </span>
                  <ArrowRight size={15} />
                </button>
              ))}
            </div>
          ) : (
            <div className="recent-empty">
              <span className="recent-icon"><BookOpen size={16} /></span>
              <p>{text(profile.language, "emptyHistory")}</p>
            </div>
          )}
        </section>
      </div>

      <div className="dashboard-safety">
        <span className="safety-icon"><ShieldCheck size={17} /></span>
        <div><strong>{text(profile.language, "privacyTitle")}</strong><p>{text(profile.language, "disclaimer")}</p></div>
      </div>
    </section>
  );
}
