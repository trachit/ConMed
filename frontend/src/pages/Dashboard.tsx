import { ArrowUpRight, Activity, BookOpen, MessageCircle, Pill, ShieldAlert, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useEffect } from 'react'
import { useApp } from '../context/useApp'
import { Card, EmptyState } from '../components/ui'

const actions = [
  { to: '/features/condet', code: 'conDET', title: 'Understand symptoms', text: 'Describe what you’re experiencing and get general information.', icon: Activity, color: 'mint' },
  { to: '/features/conex', code: 'conEX', title: 'Explore a treatment', text: 'Learn what a medication or procedure generally involves.', icon: Pill, color: 'lavender' },
  { to: '/features/conjarg', code: 'conJARG', title: 'Decode medical terms', text: 'Translate unfamiliar terms into everyday language.', icon: BookOpen, color: 'peach' },
  { to: '/features/conask', code: 'conASK', title: 'Ask about a condition', text: 'Get context-aware information about an existing diagnosis.', icon: MessageCircle, color: 'blue' },
]

export function Dashboard() {
  const { profile, conversations, refreshConversations } = useApp()
  useEffect(() => { void refreshConversations() }, [refreshConversations])
  const recent = [...conversations].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 3)
  return <div className="dashboard-page">
    <section className="welcome-banner"><div><span className="eyebrow">A CALMER WAY TO GET INFORMED</span><h2>Good to see you{profile?.country ? ',' : ''} {profile?.country ? 'there' : ''}.</h2><p>What would you like to understand today?</p></div><span className="banner-spark"><Sparkles size={25} /></span></section>
    <section className="emergency-banner"><span className="emergency-icon"><ShieldAlert size={20} /></span><p><b>Need urgent help?</b> If you may be experiencing a medical emergency, call your local emergency number now. conMED cannot provide emergency care.</p></section>
    <div className="section-heading"><div><span className="eyebrow">YOUR TOOLS</span><h2>How can we help?</h2></div></div>
    <section className="action-grid">{actions.map(({ to, code, title, text, icon: Icon, color }) => <Link className="action-card card" to={to} key={code}><span className={`action-icon ${color}`}><Icon size={21} /></span><span className="action-code">{code}</span><h3>{title}</h3><p>{text}</p><span className="action-link">Explore <ArrowUpRight size={16} /></span></Link>)}</section>
    <section className="recent-section"><div className="section-heading"><div><span className="eyebrow">PICK UP WHERE YOU LEFT OFF</span><h2>Recent conversations</h2></div><Link to="/history" className="text-link">View all <ArrowUpRight size={15} /></Link></div>
      {recent.length ? <div className="recent-list">{recent.map((item) => <Card className="recent-item" key={item.id}><span className="feature-chip">{item.featureType}</span><div><h3>{item.title}</h3><p>{item.lastMessagePreview ?? 'Open conversation'}</p></div><time>{new Date(item.updatedAt).toLocaleDateString()}</time></Card>)}</div>
        : <Card><EmptyState title="Your history starts here">When you save a conversation, it will be easy to find here.</EmptyState></Card>}
    </section>
  </div>
}
