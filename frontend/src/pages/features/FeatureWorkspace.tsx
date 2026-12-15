import { useState } from 'react'
import { AlertTriangle, ArrowRight, Clock3, ShieldCheck } from 'lucide-react'
import { api, detectEmergency, withDisclaimer, type FeatureType } from '../../services/api'
import { useApp } from '../../context/useApp'
import { Badge, Button, Card, ErrorState, Textarea } from '../../components/ui'

interface FeatureConfig {
  feature: Exclude<FeatureType, 'conASK'>
  title: string
  intro: string
  label: string
  placeholder: string
  hint: string
  requestKey: 'symptoms' | 'treatment' | 'jargon'
  resultTitle: string
}

export function FeatureWorkspace({ config }: { config: FeatureConfig }) {
  const { profile, conversations, recordConversation } = useApp()
  const [value, setValue] = useState('')
  const [response, setResponse] = useState('')
  const [emergency, setEmergency] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const saved = conversations.filter((item) => item.featureType === config.feature).slice(0, 3)

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (value.trim().length < 5) {
      setError('Please add a little more detail so the response has useful context.')
      return
    }
    setError('')
    setResponse('')
    setLoading(true)
    const urgentInput = detectEmergency(value)
    setEmergency(urgentInput)
    try {
      const result = await api.submitFeature(config.feature, {
        [config.requestKey]: value.trim(),
        age_group: profile?.ageGroup ?? 'Adult (26-60)',
        language: profile?.language ?? 'English',
        user_profile_id: profile?.privacyPreferences.storeConversations ? profile.id : undefined,
        save_to_history: Boolean(profile?.privacyPreferences.storeConversations),
      })
      const isEmergency = urgentInput || Boolean(result.emergency) || detectEmergency(result.response)
      setEmergency(isEmergency)
      setResponse(withDisclaimer(result.response))
      if (profile?.privacyPreferences.storeConversations) {
        const now = new Date().toISOString()
        recordConversation({
          id: result.conversation_id ?? `local-${crypto.randomUUID()}`,
          title: value.trim().slice(0, 80),
          createdAt: now,
          updatedAt: now,
          messageCount: 2,
          lastMessagePreview: result.response.slice(0, 200),
          language: profile.language,
          featureType: config.feature,
          messages: [
            { id: crypto.randomUUID(), role: 'user', content: value.trim(), timestamp: now },
            { id: crypto.randomUUID(), role: 'assistant', content: withDisclaimer(result.response), timestamp: now },
          ],
        })
      }
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Unable to get a response right now.')
    } finally {
      setLoading(false)
    }
  }

  return <div className="feature-page">
    <div className="feature-intro"><span className="feature-mark">{config.feature}</span><h2>{config.title}</h2><p>{config.intro}</p></div>
    <div className="feature-grid">
      <div className="feature-main">
        <Card className="feature-form-card">
          <div className="card-heading"><div><span className="eyebrow">START A NEW CHECK-IN</span><h3>{config.label}</h3></div><span className="soft-icon"><ShieldCheck size={18} /></span></div>
          <form onSubmit={submit}><label htmlFor="feature-input">{config.label}</label><Textarea id="feature-input" rows={6} maxLength={4000} value={value} onChange={(event) => { setValue(event.target.value); setEmergency(detectEmergency(event.target.value)) }} placeholder={config.placeholder} /><div className="input-meta"><span>{config.hint}</span><span>{value.length}/4000</span></div>
            <Button type="submit" disabled={loading || !value.trim()}>{loading ? 'Preparing your information…' : 'Get information'} <ArrowRight size={17} /></Button>
          </form>
          {error && <ErrorState message={error} />}
          {loading && <div className="loading-line"><span className="spinner" />Creating a clear, careful explanation…</div>}
        </Card>
        {emergency && <div className="emergency-result" role="alert"><AlertTriangle size={21} /><div><b>This may need urgent attention</b><p>If you are experiencing a medical emergency, call your local emergency number now. Do not wait for an online response.</p></div></div>}
        {response && <Card className="result-card"><div className="card-heading"><div><span className="eyebrow">YOUR INFORMATION</span><h3>{config.resultTitle}</h3></div>{emergency && <Badge tone="danger">Urgent symptoms mentioned</Badge>}</div><div className="response-copy">{response.split(/\n{2,}/).map((part, index) => <p key={`${index}-${part.slice(0, 12)}`}>{part}</p>)}</div><div className="result-disclaimer"><ShieldCheck size={16} /> General information only. This is not a diagnosis or medical advice.</div></Card>}
      </div>
      <aside className="feature-side">
        <Card className="safety-card"><span className="soft-icon"><ShieldCheck size={18} /></span><h3>A note about safety</h3><p>This tool offers general health education, not a diagnosis. Always discuss symptoms and care decisions with a qualified healthcare professional.</p></Card>
        <Card><div className="card-heading"><div><span className="eyebrow">YOUR HISTORY</span><h3>Recent {config.feature} chats</h3></div><Clock3 size={17} /></div>
          {saved.length ? <ul className="mini-history">{saved.map((item) => <li key={item.id}><strong>{item.title}</strong><small>{new Date(item.updatedAt).toLocaleDateString()}</small></li>)}</ul> : <p className="muted-copy">Saved check-ins will appear here.</p>}
        </Card>
      </aside>
    </div>
  </div>
}
