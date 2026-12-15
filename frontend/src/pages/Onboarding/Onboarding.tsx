import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, ChevronLeft, ChevronRight, HeartPulse, ShieldCheck } from 'lucide-react'
import { useApp } from '../../context/useApp'
import { profileFromInput } from '../../services/profile'
import { Button, Card, Input, Select, Textarea } from '../../components/ui'
import type { ProfileInput } from '../../services/api'
import { AGE_GROUPS, LANGUAGES } from '../../types'

const STEPS = ['Welcome', 'Age group', 'Country', 'Medical context', 'Interests', 'Language', 'Review', 'Complete']
const initialForm: ProfileInput = {
  age_group: '', country: '', language: 'English', interests: '', conditions: [], medications: [],
  privacy_store_conversations: true, privacy_analytics_opt_in: false, privacy_share_usage_data: false,
}

export function Onboarding() {
  const [step, setStep] = useState(0)
  const [form, setForm] = useState<ProfileInput>(initialForm)
  const [busy, setBusy] = useState(false)
  const { setProfile } = useApp()
  const navigate = useNavigate()
  const update = (key: keyof ProfileInput, value: string | boolean | string[]) => setForm((current) => ({ ...current, [key]: value }))
  const finish = async () => {
    setBusy(true)
    await setProfile(profileFromInput(form))
    setBusy(false)
    setStep(7)
  }
  const next = () => setStep((current) => Math.min(current + 1, 7))
  const splitList = (value: string) => value.split(',').map((item) => item.trim()).filter(Boolean)

  return <main className="onboarding-screen">
    <div className="onboarding-brand"><span className="brand-mark"><HeartPulse /></span><b>conMED</b><span>Private health education</span></div>
    <div className="onboarding-progress"><div className="progress-label"><span>GETTING STARTED</span><span>{Math.min(step + 1, 7)} of 7</span></div><div className="progress-track"><span style={{ width: `${Math.min(step, 7) / 7 * 100}%` }} /></div></div>
    <Card className="onboarding-card">
      {step === 0 && <div className="onboarding-copy"><span className="welcome-icon"><HeartPulse size={32} /></span><p className="eyebrow">WELCOME TO CONMED</p><h1>Health information,<br /><em>made clearer.</em></h1><p>Understand symptoms, treatments, and medical terms with a little more confidence. This quick setup helps us tailor explanations to you.</p><div className="trust-note"><ShieldCheck size={18} /> Your profile stays private on this device unless you choose to save it.</div><Button onClick={next}>Get started <ChevronRight size={17} /></Button></div>}
      {step === 1 && <div className="form-step"><p className="eyebrow">A LITTLE ABOUT YOU · 01</p><h1>What age group are you in?</h1><p>We use this to adapt the language in our explanations.</p><div className="choice-grid">{AGE_GROUPS.map((choice) => <button key={choice} type="button" className={`choice-card ${form.age_group === choice ? 'selected' : ''}`} onClick={() => update('age_group', choice)}>{choice}{form.age_group === choice && <Check size={17} />}</button>)}</div></div>}
      {step === 2 && <div className="form-step"><p className="eyebrow">A LITTLE ABOUT YOU · 02</p><h1>Where are you located?</h1><p>Location can help make health information more relevant to your region.</p><label htmlFor="country">Country or region</label><Input id="country" value={form.country} onChange={(event) => update('country', event.target.value)} placeholder="e.g. United States" autoComplete="country-name" /></div>}
      {step === 3 && <div className="form-step"><p className="eyebrow">PERSONALIZE YOUR EXPERIENCE · 01</p><h1>Anything we should keep in mind?</h1><p>Optional. Share existing conditions or medications so answers can stay in context. This does not replace advice from your clinician.</p><label htmlFor="conditions">Existing conditions <span className="label-optional">Optional</span></label><Textarea id="conditions" rows={3} placeholder="Separate items with commas" value={form.conditions.join(', ')} onChange={(event) => update('conditions', splitList(event.target.value))} /><label htmlFor="medications">Current medications <span className="label-optional">Optional</span></label><Textarea id="medications" rows={3} placeholder="Separate items with commas" value={form.medications.join(', ')} onChange={(event) => update('medications', splitList(event.target.value))} /></div>}
      {step === 4 && <div className="form-step"><p className="eyebrow">PERSONALIZE YOUR EXPERIENCE · 02</p><h1>What matters to you?</h1><p>Optional topics that help us make explanations feel relevant.</p><label htmlFor="interests">Interests and topics</label><Textarea id="interests" rows={4} maxLength={500} placeholder="e.g. family health, fitness, nutrition" value={form.interests} onChange={(event) => update('interests', event.target.value)} /><span className="char-count">{form.interests.length}/500</span></div>}
      {step === 5 && <div className="form-step"><p className="eyebrow">PERSONALIZE YOUR EXPERIENCE · 03</p><h1>Choose your language</h1><p>AI responses will use your preferred language when possible.</p><label htmlFor="language">Preferred language</label><Select id="language" value={form.language} onChange={(event) => update('language', event.target.value)}>{LANGUAGES.map((language) => <option key={language}>{language}</option>)}</Select></div>}
      {step === 6 && <div className="form-step"><p className="eyebrow">YOUR PROFILE · REVIEW</p><h1>Review your preferences</h1><p>You can update these choices any time from your profile.</p><dl className="review-list"><div><dt>Age group</dt><dd>{form.age_group || 'Not selected'}</dd></div><div><dt>Country</dt><dd>{form.country || 'Not selected'}</dd></div><div><dt>Language</dt><dd>{form.language}</dd></div><div><dt>Conditions</dt><dd>{form.conditions.join(', ') || 'None shared'}</dd></div><div><dt>Medications</dt><dd>{form.medications.join(', ') || 'None shared'}</dd></div></dl><label className="check-row"><input type="checkbox" checked={form.privacy_store_conversations} onChange={(event) => update('privacy_store_conversations', event.target.checked)} /><span><b>Save conversations to history</b><small>Turn this off any time. You can also clear saved conversations.</small></span></label></div>}
      {step === 7 && <div className="onboarding-copy complete-copy"><span className="welcome-icon success-icon"><Check size={32} /></span><p className="eyebrow">YOU'RE ALL SET</p><h1>Your health journey,<br /><em>on your terms.</em></h1><p>Explore the tools when you need them. Remember, conMED provides general information—not a diagnosis or medical advice.</p><Button onClick={() => navigate('/dashboard')}>Go to your dashboard <ChevronRight size={17} /></Button></div>}
      {step > 0 && step < 7 && <div className="onboarding-actions"><Button variant="ghost" onClick={() => setStep((current) => current - 1)}><ChevronLeft size={17} /> Back</Button>{step < 6
        ? <Button disabled={step === 1 ? !form.age_group : step === 2 ? !form.country.trim() : false} onClick={next}>Continue <ChevronRight size={17} /></Button>
        : <Button disabled={busy || !form.age_group || !form.country.trim()} onClick={finish}>{busy ? 'Saving…' : 'Save and continue'} <ChevronRight size={17} /></Button>}</div>}
    </Card>
    <div className="onboarding-steps" aria-label="Onboarding progress">{STEPS.slice(1, 8).map((label, index) => <span key={label} className={index + 1 <= step ? 'step-dot done' : 'step-dot'} title={label}>{index + 1 < step ? <Check size={11} /> : null}</span>)}</div>
    <p className="onboarding-disclaimer">Your information is used only to personalize your experience. <a href="/profile">Privacy controls</a></p>
  </main>
}
