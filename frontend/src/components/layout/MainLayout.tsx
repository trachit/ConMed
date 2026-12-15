import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useApp } from '../../context/useApp'
import { Toasts } from '../ui'
import { Header } from './Header'
import { Sidebar } from './Sidebar'

export function MainLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const { theme, toggleTheme, toasts, dismissToast } = useApp()
  const location = useLocation()
  const pageTitle = location.pathname === '/dashboard' ? 'Overview'
    : location.pathname === '/features/condet' ? 'Symptom check'
      : location.pathname === '/features/conex' ? 'Treatments'
        : location.pathname === '/features/conjarg' ? 'Medical terms'
          : location.pathname === '/features/conask' ? 'Ask about a condition'
            : location.pathname === '/history' ? 'Your history'
              : location.pathname === '/profile' ? 'Your profile' : 'conMED'
  return <div className={`app-shell ${collapsed ? 'sidebar-collapsed' : ''}`}>
    <Sidebar collapsed={collapsed} mobileOpen={mobileOpen} onToggleCollapse={() => setCollapsed(!collapsed)} onNavigate={() => setMobileOpen(false)} />
    <div className="main-column">
      <Header title={pageTitle} theme={theme} onToggleTheme={toggleTheme} onOpenMenu={() => setMobileOpen(!mobileOpen)} />
      <main className="page-content"><Outlet /></main>
      <footer className="app-footer">conMED is an educational tool, not a substitute for professional medical care.</footer>
    </div>
    <Toasts items={toasts} dismiss={dismissToast} />
  </div>
}
