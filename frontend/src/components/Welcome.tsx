import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  Languages,
  MessageCircle,
  Plus,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useEffect } from "react";
import { languageNames, text } from "../localization/copy";
import type { Language, Profile } from "../types";

interface WelcomeProps {
  profile: Profile;
  onGetStarted: () => void;
  onLanguageChange: (language: Language) => void;
}

function scrollToProcess() {
  const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  document.getElementById("welcome-process")?.scrollIntoView({ behavior, block: "start" });
}

export default function Welcome({ profile, onGetStarted, onLanguageChange }: WelcomeProps) {
  useEffect(() => {
    const revealItems = document.querySelectorAll<HTMLElement>("[data-reveal]");
    if (!("IntersectionObserver" in window)) {
      revealItems.forEach((element) => element.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -24px 0px" },
    );
    revealItems.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  return (
    <main className="welcome-page">
      <header className="welcome-nav">
        <a className="welcome-brand" href="#welcome-top" aria-label="conMED home">
          <span className="brand-mark"><Sparkles size={17} /></span>
          <span className="brand-name">conMED<span className="brand-period">.</span></span>
        </a>
        <nav className="welcome-nav-actions" aria-label="Welcome">
          <a className="welcome-nav-link" href="#welcome-process">{text(profile.language, "howItWorks")}</a>
          <label className="sr-only" htmlFor="welcome-language">{text(profile.language, "primaryLanguage")}</label>
          <select
            id="welcome-language"
            className="welcome-language"
            value={profile.language}
            onChange={(event) => onLanguageChange(event.target.value as Language)}
          >
            {(Object.entries(languageNames) as Array<[Language, string]>).map(([code, name]) => (
              <option value={code} key={code}>{name}</option>
            ))}
          </select>
          <button className="button button-primary welcome-nav-cta" onClick={onGetStarted}>
            {text(profile.language, "exploreConmed")} <ArrowUpRight size={15} />
          </button>
        </nav>
      </header>

      <section className="welcome-hero" id="welcome-top">
        <div className="hero-copy" data-reveal>
          <p className="hero-eyebrow"><span className="hero-eyebrow-mark"><Plus size={12} /></span>{text(profile.language, "heroEyebrow")}</p>
          <h1>
            {text(profile.language, "heroLineOne")}
            <br />
            <span className="hero-accent">{text(profile.language, "heroLineTwo")}</span>
          </h1>
          <p className="hero-description">{text(profile.language, "heroDescription")}</p>
          <div className="hero-actions">
            <button className="button button-primary button-large" onClick={onGetStarted}>
              {text(profile.language, "exploreConmed")} <ArrowRight size={16} />
            </button>
            <button className="button button-quiet hero-secondary" onClick={scrollToProcess}>
              {text(profile.language, "howItWorks")} <ArrowDown size={15} />
            </button>
          </div>
          <div className="hero-support"><ShieldCheck size={16} /><span>{text(profile.language, "heroSupport")}</span></div>
        </div>

        <figure
          className="hero-art-wrap"
          role="img"
          aria-label={text(profile.language, "visualLabel")}
          data-reveal
        >
          <div className="hero-art">
            <div className="art-grid" />
            <svg className="art-connections" viewBox="0 0 560 500" aria-hidden="true">
              <path d="M92 159 C151 159 168 202 225 214" />
              <path d="M463 143 C411 143 394 184 343 207" />
              <path d="M435 350 C383 350 371 310 335 292" />
              <path d="M139 362 C185 362 199 321 228 297" />
              <circle cx="92" cy="159" r="3" />
              <circle cx="463" cy="143" r="3" />
              <circle cx="435" cy="350" r="3" />
              <circle cx="139" cy="362" r="3" />
            </svg>
            <div className="art-orbit orbit-outer" />
            <div className="art-orbit orbit-inner" />
            <div className="art-orbit orbit-dash" />

            <div className="art-core">
              <span className="art-core-symbol"><Sparkles size={23} /></span>
              <strong>conMED</strong>
              <span>{text(profile.language, "visualMeaning")}</span>
            </div>

            <div className="art-label art-label-context">
              <span className="art-label-icon"><BookOpen size={15} /></span>
              <span><strong>{text(profile.language, "visualContext")}</strong><small>{text(profile.language, "visualContextNote")}</small></span>
              <Check className="art-check" size={14} />
            </div>
            <div className="art-label art-label-term">
              <span className="art-label-icon term-icon"><Languages size={15} /></span>
              <span><strong>{text(profile.language, "visualTerm")}</strong><small>{text(profile.language, "visualTermNote")}</small></span>
            </div>
            <div className="art-language-tag"><span className="language-tag-dot" />{languageNames[profile.language]}</div>
            <div className="art-caption"><span className="caption-rule" />{text(profile.language, "illustrationCaption")}</div>
          </div>
        </figure>
      </section>

      <section className="trust-strip" aria-label="conMED principles" data-reveal>
        <div className="trust-item">
          <span className="trust-icon"><BookOpen size={17} /></span>
          <span><strong>{text(profile.language, "trustPersonalized")}</strong><small>{text(profile.language, "trustPersonalizedNote")}</small></span>
        </div>
        <span className="trust-divider" />
        <div className="trust-item">
          <span className="trust-icon"><Languages size={17} /></span>
          <span><strong>{text(profile.language, "trustLanguages")}</strong><small>{text(profile.language, "trustLanguagesNote")}</small></span>
        </div>
        <span className="trust-divider" />
        <div className="trust-item">
          <span className="trust-icon"><ShieldCheck size={17} /></span>
          <span><strong>{text(profile.language, "trustResponsible")}</strong><small>{text(profile.language, "trustResponsibleNote")}</small></span>
        </div>
      </section>

      <section className="process-section" id="welcome-process">
        <div className="process-heading" data-reveal>
          <div>
            <p className="eyebrow">{text(profile.language, "processEyebrow")}</p>
            <h2>{text(profile.language, "processTitle")}</h2>
          </div>
          <p>{text(profile.language, "processIntro")}</p>
        </div>
        <div className="process-steps">
          <article className="process-step" data-reveal>
            <div className="step-visual step-context-visual" aria-hidden="true">
              <div className="context-sheet"><span /><span /><span /></div>
              <div className="context-orbit"><i /><i /><i /></div>
            </div>
            <div className="step-meta"><span>01</span><span className="step-line" /></div>
            <h3>{text(profile.language, "processContext")}</h3>
            <p>{text(profile.language, "processContextBody")}</p>
          </article>
          <article className="process-step" data-reveal>
            <div className="step-visual step-ask-visual" aria-hidden="true">
              <div className="ask-bubble"><MessageCircle size={17} /><span /><span /></div>
              <div className="ask-bubble ask-bubble-back"><i /><i /><i /></div>
            </div>
            <div className="step-meta"><span>02</span><span className="step-line" /></div>
            <h3>{text(profile.language, "processAsk")}</h3>
            <p>{text(profile.language, "processAskBody")}</p>
          </article>
          <article className="process-step" data-reveal>
            <div className="step-visual step-understand-visual" aria-hidden="true">
              <div className="understand-mark"><Check size={22} /></div>
              <div className="understand-ray ray-one" />
              <div className="understand-ray ray-two" />
              <div className="understand-ray ray-three" />
            </div>
            <div className="step-meta"><span>03</span><span className="step-line" /></div>
            <h3>{text(profile.language, "processUnderstand")}</h3>
            <p>{text(profile.language, "processUnderstandBody")}</p>
          </article>
        </div>
      </section>

      <section className="assistant-showcase">
        <div className="showcase-copy" data-reveal>
          <p className="eyebrow">{text(profile.language, "assistantSectionEyebrow")}</p>
          <h2>{text(profile.language, "assistantSectionTitle")}</h2>
          <p>{text(profile.language, "assistantSectionBody")}</p>
          <button className="button button-primary" onClick={onGetStarted}>
            {text(profile.language, "exploreConmed")} <ArrowRight size={15} />
          </button>
        </div>
        <div className="showcase-stage" data-reveal>
          <div className="showcase-orbit showcase-orbit-one" />
          <div className="showcase-orbit showcase-orbit-two" />
          <div className="showcase-window">
            <div className="showcase-window-bar">
              <span className="showcase-brand-mark"><Sparkles size={13} /></span>
              <span>conMED <small>· {text(profile.language, "assistant")}</small></span>
              <span className="showcase-window-status"><i /> {text(profile.language, "demo")}</span>
            </div>
            <div className="showcase-chat">
              <p className="showcase-date">{text(profile.language, "assistantSectionEyebrow")}</p>
              <div className="showcase-question">{text(profile.language, "assistantPreviewQuestion")}</div>
              <div className="showcase-answer">
                <span className="showcase-answer-mark"><MessageCircle size={14} /></span>
                <div>
                  <strong>{text(profile.language, "assistantPreviewHeading")}</strong>
                  <p>{text(profile.language, "assistantPreviewBody")}</p>
                  <div className="showcase-answer-lines"><i /><i /><i /></div>
                </div>
              </div>
              <div className="showcase-note"><ShieldCheck size={13} />{text(profile.language, "sectionFooter")}</div>
              <div className="showcase-input"><span>{text(profile.language, "askPlaceholder")}</span><span><ArrowRight size={14} /></span></div>
              <p className="showcase-browser-note">{text(profile.language, "assistantPreviewFoot")}</p>
            </div>
          </div>
          <div className="showcase-float"><span className="showcase-float-icon"><Check size={14} /></span>{text(profile.language, "visualConnect")}</div>
        </div>
      </section>

      <section className="philosophy-section" data-reveal>
        <div className="philosophy-copy">
          <p className="eyebrow">{text(profile.language, "philosophyEyebrow")}</p>
          <h2>{text(profile.language, "philosophyTitle")}</h2>
          <p>{text(profile.language, "philosophyBody")}</p>
        </div>
        <div className="philosophy-boundaries">
          <div className="boundary-row">
            <span className="boundary-symbol boundary-yes"><Check size={15} /></span>
            <div><strong>{text(profile.language, "philosophyLearn")}</strong><p>{text(profile.language, "philosophyLearnBody")}</p></div>
          </div>
          <div className="boundary-rule" />
          <div className="boundary-row">
            <span className="boundary-symbol boundary-no"><Plus size={15} /></span>
            <div><strong>{text(profile.language, "philosophyLimit")}</strong><p>{text(profile.language, "philosophyLimitBody")}</p></div>
          </div>
        </div>
      </section>

      <section className="closing-cta" data-reveal>
        <div className="closing-orbit closing-orbit-one" />
        <div className="closing-orbit closing-orbit-two" />
        <div className="closing-copy">
          <p className="closing-eyebrow">{text(profile.language, "heroEyebrow")}</p>
          <h2>{text(profile.language, "closingTitle")}</h2>
          <p>{text(profile.language, "closingBody")}</p>
        </div>
        <button className="button closing-button" onClick={onGetStarted}>
          {text(profile.language, "exploreConmed")} <ArrowUpRight size={16} />
        </button>
      </section>

      <footer className="welcome-footer">
        <a className="welcome-footer-brand" href="#welcome-top">conMED<span className="brand-period">.</span></a>
        <p>{text(profile.language, "disclaimer")}</p>
      </footer>
    </main>
  );
}
