import { ShieldCheck, Trash2 } from "lucide-react";
import { useState } from "react";
import { languageNames, text } from "../localization/copy";
import type { Language, Profile } from "../types";

interface PreferencesProps {
  profile: Profile;
  onChange: (profile: Profile) => void;
  onClearData: () => void;
}

const CONDITION_OPTIONS = [
  { value: "Diabetes", labelKey: "diabetes" },
  { value: "Heart or blood pressure condition", labelKey: "heartBloodPressure" },
  { value: "Asthma", labelKey: "asthma" },
  { value: "Other", labelKey: "otherCondition" },
] as const;
const MEDICATION_OPTIONS = [
  { value: "Blood pressure medication", labelKey: "bloodPressureMedication" },
  { value: "Diabetes medication", labelKey: "diabetesMedication" },
  { value: "Pain relief", labelKey: "painRelief" },
  { value: "Other", labelKey: "otherMedication" },
] as const;
const AGE_OPTIONS: Array<{ value: string; labelKey: Parameters<typeof text>[1] }> = [
  { value: "Child (0–12)", labelKey: "ageChild" },
  { value: "Teen (13–17)", labelKey: "ageTeen" },
  { value: "Young adult (18–25)", labelKey: "ageYoung" },
  { value: "Adult (26–60)", labelKey: "ageAdult" },
  { value: "Senior (60+)", labelKey: "ageSenior" },
];

export default function Preferences({ profile, onChange, onClearData }: PreferencesProps) {
  const [saved, setSaved] = useState(false);

  function toggle(key: "conditions" | "medications", value: string) {
    onChange({
      ...profile,
      [key]: profile[key].includes(value)
        ? profile[key].filter((item) => item !== value)
        : [...profile[key], value],
    });
    setSaved(false);
  }

  return (
    <section className="page-content">
      <div className="page-heading">
        <div>
          <p className="eyebrow">{text(profile.language, "profile")}</p>
          <h1>{text(profile.language, "profileTitle")}</h1>
          <p>{text(profile.language, "contextNote")}</p>
        </div>
      </div>

      <div className="preferences-layout">
        <div className="preferences-main">
          <section className="settings-section">
            <div className="settings-section-heading">
              <h2>{text(profile.language, "personalized")}</h2>
              <span className="optional-label">{text(profile.language, "optional")}</span>
            </div>
            <label className="field-label">
              {text(profile.language, "age")}
              <select value={profile.ageGroup} onChange={(event) => onChange({ ...profile, ageGroup: event.target.value })}>
                <option value="">—</option>
                {AGE_OPTIONS.map(({ value, labelKey }) => <option value={value} key={value}>{text(profile.language, labelKey)}</option>)}
              </select>
            </label>
            <label className="field-label">
              {text(profile.language, "country")}
              <input value={profile.country} onChange={(event) => onChange({ ...profile, country: event.target.value })} autoComplete="country-name" />
            </label>
            <div className="two-fields">
              <fieldset className="choice-fieldset">
                <legend>{text(profile.language, "conditions")}</legend>
                {CONDITION_OPTIONS.map(({ value, labelKey }) => (
                  <label className="checkbox-row" key={value}>
                    <input type="checkbox" checked={profile.conditions.includes(value)} onChange={() => toggle("conditions", value)} />
                    <span>{text(profile.language, labelKey)}</span>
                  </label>
                ))}
              </fieldset>
              <fieldset className="choice-fieldset">
                <legend>{text(profile.language, "medications")}</legend>
                {MEDICATION_OPTIONS.map(({ value, labelKey }) => (
                  <label className="checkbox-row" key={value}>
                    <input type="checkbox" checked={profile.medications.includes(value)} onChange={() => toggle("medications", value)} />
                    <span>{text(profile.language, labelKey)}</span>
                  </label>
                ))}
              </fieldset>
            </div>
            <label className="field-label">
              {text(profile.language, "interests")}
              <textarea rows={3} value={profile.interests} onChange={(event) => onChange({ ...profile, interests: event.target.value })} />
            </label>
            <label className="field-label">
              {text(profile.language, "chooseLanguage")}
              <select value={profile.language} onChange={(event) => onChange({ ...profile, language: event.target.value as Language })}>
                {(Object.entries(languageNames) as Array<[Language, string]>).map(([code, label]) => <option value={code} key={code}>{label}</option>)}
              </select>
            </label>
            <div className="settings-actions">
              <button className="button button-primary" onClick={() => setSaved(true)}>{text(profile.language, "save")}</button>
              {saved && <span className="saved-state"><ShieldCheck size={15} /> {text(profile.language, "saved")}</span>}
            </div>
          </section>
        </div>

        <aside className="privacy-card">
          <span className="privacy-card-icon"><ShieldCheck size={19} /></span>
          <h2>{text(profile.language, "privacyTitle")}</h2>
          <p>{text(profile.language, "privacyBody")}</p>
          <button className="button button-danger" onClick={onClearData}><Trash2 size={15} /> {text(profile.language, "clearData")}</button>
        </aside>
      </div>
    </section>
  );
}
