import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AlertTriangle, ArrowUp, MessageCircle, ShieldCheck } from 'lucide-react'
import { api, detectEmergency, withDisclaimer, type Message } from '../../services/api'
import { useApp } from '../../context/useApp'
import { Button, Card, ErrorState, Input } from '../../components/ui'

export function ConditionAssistant() {
  const { profile, recordConversation } = useApp()
  const [condition, setCondition] = useState(profile?.medicalContext.conditions[0] ?? '')
  const [question, setQuestion] = useState('')
  const [messages, setMessages] = useState<Message[]>([])
  const [conversationId, setConversationId] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [searchParams] = useSearchParams()
  const conversationRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const savedId = searchParams.get('conversation')
    if (!savedId) return
    void api.getConversation(savedId).then(({ data }) => {
      setConversationId(savedId)
      setMessages(data.messages ?? [])
      const firstPrompt = data.messages?.find((message) => message.role === 'user')?.content ?? ''
      const contextMatch = firstPrompt.match(/^\[(.+?)\]\s/)
      if (contextMatch) setCondition(contextMatch[1])
    }).catch(() => setError('Could not load this conversation.'))
  }, [searchParams])

  useEffect(() => {
    conversationRef.current?.scrollTo({ top: conversationRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, busy])

  const send = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!condition.trim() || !question.trim()) {
      setError('Add your existing diagnosed condition and a question to continue.')
      return
    }
    const currentQuestion = question.trim()
    const urgent = detectEmergency(currentQuestion)
    setQuestion('')
    setError('')
    setBusy(true)
    const history = messages.map(({ role, content }) => ({ role, content }))
    const userMessage: Message = { id: crypto.randomUUID(), role: 'user', content: currentQuestion, timestamp: new Date().toISOString() }
    setMessages((items) => [...items, userMessage])
    try {
      const result = await api.submitFeature('conASK', {
        condition: condition.trim(),
        question: currentQuestion,
        history,
        age_group: profile?.ageGroup ?? 'Adult (26-60)',
        language: profile?.language ?? 'English',
        user_profile_id: profile?.privacyPreferences.storeConversations ? profile.id : undefined,
        conversation_id: conversationId || undefined,
        save_to_history: Boolean(profile?.privacyPreferences.storeConversations),
      })
      const answer: Message = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: withDisclaimer(result.response),
        timestamp: new Date().toISOString(),
        metadata: { emergencyNotice: urgent || Boolean(result.emergency) },
      }
      setMessages((items) => [...items, answer])
      if (result.conversation_id) setConversationId(result.conversation_id)
      if (profile?.privacyPreferences.storeConversations) {
        const now = new Date().toISOString()
        recordConversation({
          id: result.conversation_id ?? conversationId ?? `local-${crypto.randomUUID()}`,
          title: `${condition.trim()}: ${currentQuestion}`.slice(0, 80),
          createdAt: now,
          updatedAt: now,
          messageCount: messages.length + 2,
          lastMessagePreview: result.response.slice(0, 200),
          language: profile.language,
          featureType: 'conASK',
          messages: [...messages, userMessage, answer],
        })
      }
    } catch (sendError) {
      setMessages((items) => items.filter((item) => item.id !== userMessage.id))
      setQuestion(currentQuestion)
      setError(sendError instanceof Error ? sendError.message : 'Unable to get a response right now.')
    } finally {
      setBusy(false)
    }
  }

  return <div className="feature-page"><div className="feature-intro"><span className="feature-mark">conASK</span><h2>Questions about a condition?</h2><p>Get information in context of an existing diagnosis. conASK can’t diagnose new conditions or replace your clinician’s guidance.</p></div>
    <Card className="chat-card">
      <div className="chat-context"><label htmlFor="condition">Your existing diagnosis</label><Input id="condition" value={condition} onChange={(event) => setCondition(event.target.value)} placeholder="e.g. asthma, type 2 diabetes" /><span>Only discuss a condition diagnosed by a healthcare professional.</span></div>
      {detectEmergency(question) && <div className="emergency-result compact" role="alert"><AlertTriangle size={20} /><p>If this may be an emergency, contact your local emergency services now. Do not wait for a response.</p></div>}
      <div className="chat-messages" ref={conversationRef} aria-live="polite">
        {!messages.length && <div className="chat-welcome"><span className="welcome-icon"><MessageCircle /></span><h3>What would you like to know?</h3><p>Ask about your condition, symptoms, or what to expect.</p><div className="suggestion-chips">{['What should I ask my doctor?', 'Can you explain my condition?'].map((suggestion) => <button key={suggestion} onClick={() => setQuestion(suggestion)}>{suggestion}</button>)}</div></div>}
        {messages.map((message) => <div key={message.id} className={`chat-message ${message.role === 'user' ? 'from-user' : 'from-assistant'}`}><span className="message-label">{message.role === 'user' ? 'YOU' : 'conMED'}</span><p>{message.content}</p></div>)}
        {busy && <div className="chat-message from-assistant"><span className="message-label">conMED</span><div className="loading-line"><span className="spinner" />Thinking carefully…</div></div>}
      </div>
      {error && <ErrorState message={error} />}
      <form className="chat-compose" onSubmit={send}><Input aria-label="Your question" value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Ask a question about your condition…" maxLength={4000} /><Button type="submit" aria-label="Send question" disabled={busy || !question.trim() || !condition.trim()}><ArrowUp size={19} /></Button><small><ShieldCheck size={13} /> General health information only. For emergencies, call your local emergency number.</small></form>
    </Card>
  </div>
}
