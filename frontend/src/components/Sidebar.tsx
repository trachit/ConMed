import {
  BookOpen,
  MessageCircle,
  MessagesSquare,
  PanelLeftClose,
  Plus,
  Settings2,
  Sparkles,
} from "lucide-react";
import type { ReactNode } from "react";
import type { Page, Profile } from "../types";
import { text } from "../localization/copy";
import type { ApiConnectionStatus } from "../services/api/client";

interface SidebarProps {
  activePage: Page;
  profile: Profile;
  demoMode: boolean;
  apiStatus: ApiConnectionStatus | "checking";
  onNavigate: (page: Page) => void;
  onNewConversation: () => void;
}

const navigation: Array<{ page: Page; icon: ReactNode; labelKey: Parameters<typeof text>[1] }> = [
  { page: "dashboard", icon: <PanelLeftClose size={18} />, labelKey: "dashboard" },
  { page: "assistant", icon: <MessageCircle size={18} />, labelKey: "assistant" },
  { page: "library", icon: <BookOpen size={18} />, labelKey: "library" },
  { page: "history", icon: <MessagesSquare size={18} />, labelKey: "history" },
  { page: "profile", icon: <Settings2 size={18} />, labelKey: "profile" },
];

export default function Sidebar({
  activePage,
  profile,
  demoMode,
  apiStatus,
  onNavigate,
  onNewConversation,
}: SidebarProps) {
  const statusKey = ({
    checking: "backendChecking",
    connected: "backendConnected",
    "provider-unconfigured": "backendUnconfigured",
    offline: "backendOffline",
    unavailable: "backendUnavailable",
  } as const)[apiStatus];

  return (
    <aside className="sidebar" aria-label="Main navigation">
      <button className="brand-lockup" onClick={() => onNavigate("dashboard")} aria-label="conMED overview">
        <span className="brand-mark"><Sparkles size={18} /></span>
        <span className="brand-name">conMED<span className="brand-period">.</span></span>
      </button>

      <button className="button button-primary new-conversation" onClick={onNewConversation}>
        <Plus size={17} />
        {text(profile.language, "newChat")}
      </button>

      <nav className="side-nav">
        <p className="nav-caption">{text(profile.language, "menu")}</p>
        {navigation.map(({ page, icon, labelKey }) => (
          <button
            key={page}
            className={`nav-link ${activePage === page ? "is-active" : ""}`}
            onClick={() => onNavigate(page)}
            aria-current={activePage === page ? "page" : undefined}
          >
            {icon}
            <span>{text(profile.language, labelKey)}</span>
          </button>
        ))}
      </nav>

      <div className="sidebar-foot">
        <div className="privacy-chip">
          <span className={`status-dot ${demoMode ? "" : `status-dot--${apiStatus}`}`} />
          {text(profile.language, demoMode ? "demo" : "apiMode")}
        </div>
        {!demoMode && (
          <p className="backend-status" role="status" aria-live="polite">
            {text(profile.language, statusKey)}
          </p>
        )}
        {demoMode ? (
          <p>{text(profile.language, "privacyBody")}</p>
        ) : apiStatus === "connected" ? (
          <p>{text(profile.language, "apiModeNote")}</p>
        ) : null}
      </div>
    </aside>
  );
}
