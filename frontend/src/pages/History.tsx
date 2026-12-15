import { useEffect, useMemo, useState } from 'react'
import { ArrowDownToLine, Search, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/useApp'
import { api, getConversationsForExport, type Conversation, type FeatureType, type Message } from '../services/api'
import { Button, Card, EmptyState, Input, Modal, Select } from '../components/ui'

const featureNames: Record<FeatureType, string> = {
  conDET: 'Symptom check',
  conEX: 'Treatment explanation',
  conJARG: 'Medical term',
  conASK: 'Condition assistant',
}

export function History() {
  const { profile, conversations, refreshConversations, removeConversation, toast } = useApp()
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null)
  const [selected, setSelected] = useState<Conversation | null>(null)
  const [detail, setDetail] = useState<Message[]>([])
  const [detailError, setDetailError] = useState('')
  const [exporting, setExporting] = useState(false)
  useEffect(() => { void refreshConversations() }, [refreshConversations])

  const visible = useMemo(() => conversations.filter((item) => {
    const typeMatches = filter === 'all' || item.featureType === filter
    const textMatches = `${item.title} ${item.lastMessagePreview ?? ''}`.toLowerCase().includes(search.toLowerCase())
    return typeMatches && textMatches
  }), [conversations, filter, search])

  const exportHistory = async () => {
    setExporting(true)
    try {
      const completeHistory = await getConversationsForExport(conversations)
      const file = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), conversations: completeHistory }, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(file)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = 'conmed-history.json'
      anchor.click()
      URL.revokeObjectURL(url)
      toast('Your conversation history was exported.', 'success')
    } catch (error) {
      toast(error instanceof Error ? `Could not export all conversations: ${error.message}` : 'Could not export all conversations.', 'error')
    } finally {
      setExporting(false)
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    try {
      await removeConversation(deleteTarget)
      toast('Conversation deleted.', 'success')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not delete the conversation.', 'error')
    } finally {
      setDeleteTarget(null)
    }
  }

  const openConversation = async (item: Conversation) => {
    setSelected(item)
    setDetail(item.messages ?? [])
    setDetailError('')
    if (item.id.startsWith('local-')) return
    try {
      const { data } = await api.getConversation(item.id)
      setDetail(data.messages ?? [])
    } catch (error) {
      if (!item.messages?.length) setDetailError(error instanceof Error ? error.message : 'Could not load this conversation.')
    }
  }

  return <div className="history-page"><div className="page-intro-row"><div><span className="eyebrow">YOUR SAVED INFORMATION</span><h2>Conversation history</h2><p>Only saved conversations are shown. Manage or remove them any time.</p></div><Button variant="secondary" onClick={() => void exportHistory()} disabled={!conversations.length || exporting}><ArrowDownToLine size={17} /> {exporting ? 'Exporting…' : 'Export'}</Button></div>
    {!profile?.privacyPreferences.storeConversations && <div className="privacy-callout">Conversation saving is currently turned off. New chats won’t appear in your history.</div>}
    <Card className="history-card"><div className="history-controls"><div className="search-field"><Search size={17} /><Input aria-label="Search history" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search conversations…" /></div><Select aria-label="Filter by feature" value={filter} onChange={(event) => setFilter(event.target.value)}><option value="all">All tools</option>{Object.entries(featureNames).map(([key, value]) => <option value={key} key={key}>{value}</option>)}</Select></div>
      {visible.length ? <div className="history-list">{visible.map((item) => <article className="history-row" key={item.id}><button className="history-open" type="button" onClick={() => void openConversation(item)}><span className={`feature-code code-${item.featureType.toLowerCase()}`}>{item.featureType}</span><div><h3>{item.title}</h3><p>{item.lastMessagePreview ?? 'No preview available'}</p><small>{featureNames[item.featureType]} · {new Date(item.updatedAt).toLocaleString()} · {item.messageCount} messages</small></div></button><Button variant="ghost" aria-label={`Delete ${item.title}`} onClick={() => setDeleteTarget(item.id)}><Trash2 size={17} /></Button></article>)}</div> : <EmptyState title={conversations.length ? 'No matching conversations' : 'No saved conversations yet'}>{conversations.length ? 'Try another search or filter.' : 'Conversations you choose to save will appear here.'}</EmptyState>}
    </Card>
    <Modal open={Boolean(deleteTarget)} title="Delete conversation?" onClose={() => setDeleteTarget(null)}><p className="modal-copy">This conversation and its messages will be permanently removed.</p><div className="modal-actions"><Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button><Button variant="danger" onClick={() => void confirmDelete()}>Delete conversation</Button></div></Modal>
    <Modal open={Boolean(selected)} title={selected?.title ?? 'Conversation'} onClose={() => setSelected(null)}>{detailError && <p className="modal-copy">{detailError}</p>}{detail.length
      ? <div className="history-transcript">{detail.map((message) => <div key={message.id} className={`chat-message ${message.role === 'user' ? 'from-user' : 'from-assistant'}`}><span className="message-label">{message.role === 'user' ? 'YOU' : 'conMED'}</span><p>{message.content}</p></div>)}</div>
      : !detailError && <p className="modal-copy">This saved entry does not contain a transcript.</p>}{selected?.featureType === 'conASK' && !selected.id.startsWith('local-') && <div className="modal-actions"><Link className="button button-primary" to={`/features/conask?conversation=${encodeURIComponent(selected.id)}`} onClick={() => setSelected(null)}>Continue conversation</Link></div>}</Modal>
  </div>
}
