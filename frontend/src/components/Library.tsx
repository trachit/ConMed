import { ArrowUpRight, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { LIBRARY_CATEGORIES, LIBRARY_TOPICS, type LibraryCategory } from "../data/library";
import { text, type CopyKey } from "../localization/copy";
import type { Profile } from "../types";

interface LibraryProps {
  profile: Profile;
  onAsk: (prompt: string) => void;
}

const CATEGORY_COPY: Record<LibraryCategory, CopyKey> = {
  "All topics": "allTopics",
  "Medical terms": "medicalTerms",
  Treatments: "treatmentCategory",
  "Everyday health": "everydayHealth",
};

export default function Library({ profile, onAsk }: LibraryProps) {
  const [category, setCategory] = useState<LibraryCategory>("All topics");
  const [query, setQuery] = useState("");
  const visibleTopics = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase();
    return LIBRARY_TOPICS.filter((topic) => {
      const matchesCategory = category === "All topics" || topic.category === category;
      const matchesQuery =
        !normalized ||
        `${text(profile.language, topic.titleKey)} ${text(profile.language, topic.descriptionKey)} ${text(profile.language, CATEGORY_COPY[topic.category])}`
          .toLocaleLowerCase()
          .includes(normalized);
      return matchesCategory && matchesQuery;
    });
  }, [category, profile.language, query]);

  return (
    <section className="page-content">
      <div className="page-heading">
        <div>
          <p className="eyebrow">{text(profile.language, "library")}</p>
          <h1>{text(profile.language, "categories")}</h1>
          <p>{text(profile.language, "libraryIntro")}</p>
        </div>
        <div className="search-field">
          <Search size={17} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={text(profile.language, "search")} aria-label={text(profile.language, "search")} />
        </div>
      </div>

      <div className="filter-row" role="group" aria-label={text(profile.language, "categories")}>
        {LIBRARY_CATEGORIES.map((item) => (
          <button className={`filter-chip ${category === item ? "active" : ""}`} onClick={() => setCategory(item)} key={item}>
            {text(profile.language, CATEGORY_COPY[item])}
          </button>
        ))}
      </div>

      {visibleTopics.length ? (
        <div className="library-grid">
          {visibleTopics.map((topic, index) => (
            <article className="library-card" key={topic.id}>
              <div className={`library-index tint-${index % 4}`}>0{index + 1}</div>
              <span className="category-label">{text(profile.language, CATEGORY_COPY[topic.category])}</span>
              <h2>{text(profile.language, topic.titleKey)}</h2>
              <p>{text(profile.language, topic.descriptionKey)}</p>
              <button className="text-link" onClick={() => onAsk(text(profile.language, topic.promptKey))}>
                {text(profile.language, "openAssistant")} <ArrowUpRight size={15} />
              </button>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-panel"><p>{text(profile.language, "noResults")}</p></div>
      )}
      <div className="library-disclaimer">{text(profile.language, "disclaimer")}</div>
    </section>
  );
}
