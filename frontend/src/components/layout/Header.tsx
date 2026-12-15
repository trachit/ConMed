import { Moon, Sun } from 'lucide-react'
import { Button } from '../ui'

export function Header({ title, theme, onToggleTheme, onOpenMenu }: {
  title: string
  theme: 'light' | 'dark'
  onToggleTheme: () => void
  onOpenMenu: () => void
}) {
  return <header className="topbar">
    <button className="mobile-menu" aria-label="Open menu" onClick={onOpenMenu}>☰</button>
    <div><span className="eyebrow">YOUR HEALTH COMPANION</span><h1>{title}</h1></div>
    <div className="topbar-actions"><span className="privacy-status"><span />Private by design</span><Button variant="ghost" aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`} onClick={onToggleTheme}>{theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}</Button></div>
  </header>
}
