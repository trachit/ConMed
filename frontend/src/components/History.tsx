import { ArrowUpRight, MessageCircle, Search, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { text } from "../localization/copy";
import type { Conversation, Profile } from "../types";

interface HistoryProps {
  profile: Profile;
  conversations: Conversation[];
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
}

export default function History({ profile, conversations, onOpen, onDelete }: HistoryProps) {
  const [query, setQuery] = useState("");
  const grouped = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    const matches = [...conversations]
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .filter((conversation) => `${conversation.title} ${conversation.messages.map((message) => message.content).join(" ")}`.toLocaleLowerCase().includes(search));
    return matches.reduce<Record<string, Conversation[]>>((groups, conversation) => {
      const date = new Date(conversation.updatedAt);
      const group = date.toDateString() === new Date().toDateString()
        ? text(profile.language, "today")
        : date.toLocaleDateString(undefined, { month: "long", year: "numeric" });
      groups[group] ??= [];
      groups[group].push(conversation);
      return groups;
    }, {});
  }, [conversations, profile.language, query]);

  return (
    <section className="page-content">
      <div className="page-heading">
        <div>
          <p className="eyebrow">{text(profile.language, "history")}</p>
          <h1>{text(profile.language, "recent")}</h1>
          <p>{text(profile.language, "emptyHistory")}</p>
        </div>
        <div className="search-field">
          <Search size={17} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={text(profile.language, "search")} aria-label={text(profile.language, "search")} />
        </div>
      </div>
      {Object.keys(grouped).length ? (
        <div className="history-groups">
          {Object.entries(grouped).map(([group, items]) => (
            <section key={group} className="history-group">
              <h2>{group}</h2>
              {items.map((conversation) => (
                <article className="history-row" key={conversation.id}>
                  <span className="recent-icon"><MessageCircle size={17} /></span>
                  <button className="history-open" onClick={() => onOpen(conversation.id)}>
                    <strong>{conversation.title}</strong>
                    <span>{conversation.messages[0]?.content ?? text(profile.language, "noMessages")}</span>
                  </button>
                  <time>{new Date(conversation.updatedAt).toLocaleDateString()}</time>
                  <button className="icon-button danger-hover" onClick={() => onDelete(conversation.id)} aria-label={`${text(profile.language, "delete")} ${conversation.title}`}>
                    <Trash2 size={16} />
                  </button>
                  <ArrowUpRight size={15} className="history-arrow" />
                </article>
              ))}
            </section>
          ))}
        </div>
      ) : (
        <div className="empty-panel">
          <span className="empty-orbit"><MessageCircle size={22} /></span>
          <h2>{text(profile.language, "emptyHistory")}</h2>
          <p>{text(profile.language, "noMessages")}</p>
        </div>
      )}
    </section>
  );
}
