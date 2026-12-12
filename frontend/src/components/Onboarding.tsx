import { ArrowLeft, ArrowRight, Check, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { languageNames, text } from "../localization/copy";
import type { Language, Profile } from "../types";

interface OnboardingProps {
  initialProfile: Profile;
  onComplete: (profile: Profile) => void;
}

const STEP_TITLE_KEYS = ["age", "country", "conditions", "interests", "chooseLanguage", "review"] as const;
const CONDITIONS = [
  { value: "Diabetes", labelKey: "diabetes" },
  { value: "Heart or blood pressure condition", labelKey: "heartBloodPressure" },
  { value: "Asthma", labelKey: "asthma" },
  { value: "Other", labelKey: "otherCondition" },
] as const;
const MEDICATIONS = [
  { value: "Blood pressure medication", labelKey: "bloodPressureMedication" },
  { value: "Diabetes medication", labelKey: "diabetesMedication" },
  { value: "Pain relief", labelKey: "painRelief" },
  { value: "Other", labelKey: "otherMedication" },
] as const;
const AGE_OPTIONS = [
  { value: "Child (0–12)", labelKey: "ageChild" },
  { value: "Teen (13–17)", labelKey: "ageTeen" },
  { value: "Young adult (18–25)", labelKey: "ageYoung" },
  { value: "Adult (26–60)", labelKey: "ageAdult" },
  { value: "Senior (60+)", labelKey: "ageSenior" },
] as const;

export default function Onboarding({ initialProfile, onComplete }: OnboardingProps) {
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Profile>(initialProfile);
  const language = draft.language;
  const title = text(language, STEP_TITLE_KEYS[step]);

  function toggleListValue(key: "conditions" | "medications", value: string) {
    setDraft((current) => ({
      ...current,
      [key]: current[key].includes(value)
        ? current[key].filter((item) => item !== value)
        : [...current[key], value],
    }));
  }

  function goNext() {
    if (step === STEP_TITLE_KEYS.length - 1) {
      onComplete(draft);
      return;
    }
    setStep((current) => Math.min(current + 1, STEP_TITLE_KEYS.length - 1));
  }

  return (
    <main className="onboarding-page">
      <header className="onboarding-top">
        <button className="brand-lockup" onClick={() => onComplete(draft)} aria-label="Skip setup">
          <span className="brand-mark"><ShieldCheck size={18} /></span>
          <span className="brand-name">conMED<span className="brand-period">.</span></span>
        </button>
        <span className="small-muted">{text(language, "welcomePrivacy")}</span>
      </header>

      <section className="onboarding-card" aria-labelledby="onboarding-title">
        <div className="onboarding-progress">
          <div className="progress-label">
            <span>{text(language, "step")} {step + 1} <span className="muted-inline">/ {STEP_TITLE_KEYS.length}</span></span>
            <span>{Math.round(((step + 1) / STEP_TITLE_KEYS.length) * 100)}%</span>
          </div>
          <div className="progress-track"><span style={{ width: `${((step + 1) / STEP_TITLE_KEYS.length) * 100}%` }} /></div>
        </div>

        <div className="onboarding-content">
          <p className="eyebrow">{text(language, "onboardingTitle")}</p>
          <h1 id="onboarding-title">{title}</h1>
          <p className="onboarding-description">{text(language, "contextNote")}</p>

          {step === 0 && (
            <div className="option-grid">
              {AGE_OPTIONS.map(({ labelKey, value }) => (
                <button
                  type="button"
                  className={`option-button ${draft.ageGroup === value ? "selected" : ""}`}
                  key={value}
                  onClick={() => setDraft((current) => ({ ...current, ageGroup: value }))}
                >
                  {text(language, labelKey)}
                  {draft.ageGroup === value && <Check size={16} />}
                </button>
              ))}
            </div>
          )}

          {step === 1 && (
            <label className="field-label">
              {text(language, "country")} <span className="optional-label">· {text(language, "optional")}</span>
              <input
                autoComplete="country-name"
                value={draft.country}
                onChange={(event) => setDraft((current) => ({ ...current, country: event.target.value }))}
                placeholder={text(language, "countryPlaceholder")}
              />
            </label>
          )}

          {step === 2 && (
            <div className="two-fields">
              <fieldset className="choice-fieldset">
                <legend>{text(language, "conditions")} <span className="optional-label">· {text(language, "optional")}</span></legend>
                {CONDITIONS.map(({ value, labelKey }) => (
                  <label className="checkbox-row" key={value}>
                    <input type="checkbox" checked={draft.conditions.includes(value)} onChange={() => toggleListValue("conditions", value)} />
                    <span>{text(language, labelKey)}</span>
                  </label>
                ))}
              </fieldset>
              <fieldset className="choice-fieldset">
                <legend>{text(language, "medications")} <span className="optional-label">· {text(language, "optional")}</span></legend>
                {MEDICATIONS.map(({ value, labelKey }) => (
                  <label className="checkbox-row" key={value}>
                    <input type="checkbox" checked={draft.medications.includes(value)} onChange={() => toggleListValue("medications", value)} />
                    <span>{text(language, labelKey)}</span>
                  </label>
                ))}
              </fieldset>
            </div>
          )}

          {step === 3 && (
            <label className="field-label">
              {text(language, "interests")} <span className="optional-label">· {text(language, "optional")}</span>
              <textarea
                rows={3}
                value={draft.interests}
                onChange={(event) => setDraft((current) => ({ ...current, interests: event.target.value }))}
                placeholder={text(language, "interestsPlaceholder")}
              />
            </label>
          )}

          {step === 4 && (
            <div className="option-grid">
              {(Object.entries(languageNames) as Array<[Language, string]>).map(([code, name]) => (
                <button
                  type="button"
                  className={`option-button ${draft.language === code ? "selected" : ""}`}
                  key={code}
                  onClick={() => setDraft((current) => ({ ...current, language: code }))}
                >
                  {name}
                  {draft.language === code && <Check size={16} />}
                </button>
              ))}
            </div>
          )}

          {step === 5 && (
            <div className="review-list">
              <ReviewRow label={text(language, "age")} value={text(language, AGE_OPTIONS.find(({ value }) => value === draft.ageGroup)?.labelKey ?? "optional")} />
              <ReviewRow label={text(language, "country")} value={draft.country} />
              <ReviewRow label={text(language, "conditions")} value={CONDITIONS.filter(({ value }) => draft.conditions.includes(value)).map(({ labelKey }) => text(language, labelKey)).join(", ")} />
              <ReviewRow label={text(language, "medications")} value={MEDICATIONS.filter(({ value }) => draft.medications.includes(value)).map(({ labelKey }) => text(language, labelKey)).join(", ")} />
              <ReviewRow label={text(language, "interests")} value={draft.interests} />
              <ReviewRow label={text(language, "chooseLanguage")} value={languageNames[draft.language]} />
            </div>
          )}

          <div className="privacy-note">
            <ShieldCheck size={18} />
            <span>{text(language, "privacyBody")}</span>
          </div>
        </div>

        <footer className="onboarding-actions">
          <button className="button button-quiet" onClick={() => setStep((current) => Math.max(current - 1, 0))} disabled={step === 0}>
            <ArrowLeft size={16} /> {text(language, "back")}
          </button>
          <div className="action-group">
            {step < STEP_TITLE_KEYS.length - 1 && (
              <button className="button button-quiet" onClick={() => setStep((current) => Math.min(current + 1, STEP_TITLE_KEYS.length - 1))}>
                {text(language, "skip")}
              </button>
            )}
            <button className="button button-primary" onClick={goNext}>
              {step === STEP_TITLE_KEYS.length - 1 ? text(language, "finish") : text(language, "continue")}
              <ArrowRight size={16} />
            </button>
          </div>
        </footer>
      </section>
    </main>
  );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return <div className="review-row"><span>{label}</span><strong>{value || "—"}</strong></div>;
}
