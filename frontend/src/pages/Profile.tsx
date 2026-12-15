import { useState } from 'react'
import { Download, ShieldCheck, Trash2 } from 'lucide-react'
import { useApp } from '../context/useApp'
import { getConversationsForExport } from '../services/api'
import { Button, Card, Input, Modal, Select, Textarea } from '../components/ui'
import { AGE_GROUPS, LANGUAGES } from '../types'

export function ProfilePage() {
  const { profile, conversations, updateProfile, clearHistory, toast } = useApp()
  const [draft, setDraft] = useState(profile)
  const [clearOpen, setClearOpen] = useState(false)
  const [saved, setSaved] = useState(false)
  const [exporting, setExporting] = useState(false)
  if (!draft) return null

  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    await updateProfile(draft)
    setSaved(true)
    toast('Your profile was updated.', 'success')
  }
  const setPrivacy = (key: 'storeConversations' | 'analyticsOptIn' | 'shareUsageData', value: boolean) => {
    setDraft((current) => current ? { ...current, privacyPreferences: { ...current.privacyPreferences, [key]: value } } : current)
  }
  const downloadProfile = async () => {
    setExporting(true)
    try {
      const completeHistory = await getConversationsForExport(conversations)
      const blob = new Blob([JSON.stringify({ profile: draft, conversations: completeHistory }, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = 'conmed-data.json'
      anchor.click()
      URL.revokeObjectURL(url)
      toast('Your profile and saved history were exported.', 'success')
    } catch (error) {
      toast(error instanceof Error ? `Could not export all conversations: ${error.message}` : 'Could not export all conversations.', 'error')
    } finally {
      setExporting(false)
    }
  }
  const doClear = async () => {
    try {
      await clearHistory()
      toast('Your conversation history was cleared.', 'success')
      setClearOpen(false)
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not clear conversation history.', 'error')
    }
  }

  return <div className="profile-page"><div className="page-intro-row"><div><span className="eyebrow">YOUR PREFERENCES</span><h2>Profile & privacy</h2><p>Personalize your experience and decide what stays saved.</p></div><Button variant="secondary" onClick={() => void downloadProfile()} disabled={exporting}><Download size={17} /> {exporting ? 'Exporting…' : 'Export my data'}</Button></div>
    <form onSubmit={(event) => void save(event)} className="profile-form">
      <Card><div className="card-heading"><div><span className="eyebrow">PERSONAL DETAILS</span><h3>About you</h3></div></div><div className="form-grid"><div><label htmlFor="profile-age">Age group</label><Select id="profile-age" value={draft.ageGroup} onChange={(event) => { const ageGroup = AGE_GROUPS.find((value) => value === event.target.value); if (ageGroup) setDraft({ ...draft, ageGroup }) }}>{AGE_GROUPS.map((age) => <option key={age}>{age}</option>)}</Select></div><div><label htmlFor="profile-country">Country or region</label><Input id="profile-country" value={draft.country} onChange={(event) => setDraft({ ...draft, country: event.target.value })} /></div><div><label htmlFor="profile-language">Preferred language</label><Select id="profile-language" value={draft.language} onChange={(event) => { const language = LANGUAGES.find((value) => value === event.target.value); if (language) setDraft({ ...draft, language }) }}>{LANGUAGES.map((language) => <option key={language}>{language}</option>)}</Select></div><div><label htmlFor="profile-interests">Interests</label><Input id="profile-interests" maxLength={500} value={draft.interests} onChange={(event) => setDraft({ ...draft, interests: event.target.value })} /></div></div></Card>
      <Card><div className="card-heading"><div><span className="eyebrow">HEALTH CONTEXT</span><h3>Personalization (optional)</h3></div></div><p className="muted-copy">This information helps provide context. Avoid sharing anything you don’t want stored.</p><div className="form-grid"><div><label htmlFor="profile-conditions">Existing conditions</label><Textarea id="profile-conditions" rows={3} value={draft.medicalContext.conditions.join(', ')} onChange={(event) => setDraft({ ...draft, medicalContext: { ...draft.medicalContext, conditions: event.target.value.split(',').map((item) => item.trim()).filter(Boolean) } })} placeholder="Separate items with commas" /></div><div><label htmlFor="profile-meds">Current medications</label><Textarea id="profile-meds" rows={3} value={draft.medicalContext.medications.join(', ')} onChange={(event) => setDraft({ ...draft, medicalContext: { ...draft.medicalContext, medications: event.target.value.split(',').map((item) => item.trim()).filter(Boolean) } })} placeholder="Separate items with commas" /></div></div></Card>
      <Card><div className="card-heading"><div><span className="eyebrow">YOU'RE IN CONTROL</span><h3>Privacy settings</h3></div><ShieldCheck size={19} /></div><div className="privacy-options">
        <label className="check-row"><input type="checkbox" checked={draft.privacyPreferences.storeConversations} onChange={(event) => setPrivacy('storeConversations', event.target.checked)} /><span><b>Save conversations to history</b><small>Store chats locally and in the backend history for this profile.</small></span></label>
        <label className="check-row"><input type="checkbox" checked={draft.privacyPreferences.analyticsOptIn} onChange={(event) => setPrivacy('analyticsOptIn', event.target.checked)} /><span><b>Allow anonymous usage analytics</b><small>Optional product usage information. Off by default.</small></span></label>
        <label className="check-row"><input type="checkbox" checked={draft.privacyPreferences.shareUsageData} onChange={(event) => setPrivacy('shareUsageData', event.target.checked)} /><span><b>Share usage data</b><small>Optional sharing of usage information. Off by default.</small></span></label>
      </div></Card>
      <div className="profile-actions"><Button type="submit">Save changes</Button>{saved && <span className="saved-note">Saved</span>}</div>
    </form>
    <Card className="danger-zone"><div><h3>Clear conversation history</h3><p>Delete all saved conversations and messages. This can’t be undone.</p></div><Button variant="danger" onClick={() => setClearOpen(true)} disabled={!conversations.length}><Trash2 size={16} /> Clear history</Button></Card>
    <Modal open={clearOpen} title="Clear all history?" onClose={() => setClearOpen(false)}><p className="modal-copy">All saved conversations will be permanently deleted.</p><div className="modal-actions"><Button variant="secondary" onClick={() => setClearOpen(false)}>Cancel</Button><Button variant="danger" onClick={() => void doClear()}>Clear history</Button></div></Modal>
  </div>
}
