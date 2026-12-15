import { NavLink } from 'react-router-dom'
import { Activity, BookOpen, ChevronLeft, ChevronRight, Clock3, HeartPulse, Home, MessageCircle, Pill, Settings, Stethoscope } from 'lucide-react'
import { useApp } from '../../context/useApp'
import { Avatar, Button } from '../ui'

const navItems = [
  { to: '/dashboard', label: 'Overview', icon: Home, end: true },
  { to: '/features/condet', label: 'Symptom check', icon: Activity },
  { to: '/features/conex', label: 'Treatments', icon: Pill },
  { to: '/features/conjarg', label: 'Medical terms', icon: BookOpen },
  { to: '/features/conask', label: 'Ask about a condition', icon: MessageCircle },
  { to: '/history', label: 'Your history', icon: Clock3 },
]

interface SidebarProps {
  collapsed: boolean
  mobileOpen: boolean
  onToggleCollapse: () => void
  onNavigate: () => void
}

export function Sidebar({ collapsed, mobileOpen, onToggleCollapse, onNavigate }: SidebarProps) {
  const { profile } = useApp()
  return <aside className={`sidebar ${mobileOpen ? 'mobile-open' : ''}`}>
    <NavLink className="brand" to="/dashboard" onClick={onNavigate}><span className="brand-mark"><HeartPulse size={22} /></span><span>con<span className="brand-accent">MED</span><small>Care, made clearer</small></span></NavLink>
    <div className="sidebar-label">YOUR SPACE</div>
    <nav className="side-nav" aria-label="Main navigation">
      {navItems.map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end} onClick={onNavigate} title={collapsed ? label : undefined}>
        <Icon size={19} /><span>{label}</span>
      </NavLink>)}
    </nav>
    <div className="sidebar-bottom">
      <div className="privacy-note"><Stethoscope size={18} /><span>Health information, explained with care.</span></div>
      <NavLink to="/profile" className="profile-link" onClick={onNavigate}>
        <Avatar name={profile?.country ?? 'My profile'} size="sm" /><span><b>My profile</b><small>Personalize your care</small></span><Settings size={16} />
      </NavLink>
    </div>
    <Button className="collapse-button" variant="ghost" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={onToggleCollapse}>{collapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}</Button>
  </aside>
}
