import type { ButtonHTMLAttributes, InputHTMLAttributes, TextareaHTMLAttributes, SelectHTMLAttributes, ReactNode } from 'react'
import { X } from 'lucide-react'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; size?: 'sm' | 'md' }
export function Button({ variant = 'primary', size = 'md', className = '', ...props }: ButtonProps) {
  return <button className={`button button-${variant} button-${size} ${className}`} {...props} />
}
export function Input(props: InputHTMLAttributes<HTMLInputElement>) { return <input className={`field ${props.className ?? ''}`} {...props} /> }
export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) { return <textarea className={`field textarea ${props.className ?? ''}`} {...props} /> }
export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) { return <select className={`field ${props.className ?? ''}`} {...props} /> }
export function Card({ children, className = '' }: { children: ReactNode; className?: string }) { return <section className={`card ${className}`}>{children}</section> }
export function Badge({ children, tone = 'default' }: { children: ReactNode; tone?: 'default' | 'success' | 'warning' | 'danger' }) { return <span className={`badge badge-${tone}`}>{children}</span> }
export function Avatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' | 'lg' }) { return <span className={`avatar avatar-${size}`} aria-label={name}>{name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'U'}</span> }
export function Modal({ open, title, children, onClose }: { open: boolean; title: string; children: ReactNode; onClose: () => void }) {
  if (!open) return null
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <section className="modal card" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <header className="modal-header"><h2 id="modal-title">{title}</h2><Button variant="ghost" aria-label="Close dialog" onClick={onClose}><X size={18} /></Button></header>
      {children}
    </section>
  </div>
}
export function Toasts({ items, dismiss }: { items: { id: string; message: string; tone: string }[]; dismiss: (id: string) => void }) {
  return <div className="toast-stack" aria-live="polite">{items.map((item) => <div key={item.id} className={`toast toast-${item.tone}`}>
    <span>{item.message}</span><button aria-label="Dismiss notification" onClick={() => dismiss(item.id)}><X size={16} /></button>
  </div>)}</div>
}
export function Tabs({ tabs, active, onChange }: { tabs: { id: string; label: string }[]; active: string; onChange: (id: string) => void }) {
  return <div className="tabs" role="tablist">{tabs.map((tab) => <button key={tab.id} type="button" role="tab" aria-selected={tab.id === active} className={tab.id === active ? 'tab active' : 'tab'} onClick={() => onChange(tab.id)}>{tab.label}</button>)}</div>
}
export function Accordion({ title, children }: { title: string; children: ReactNode }) { return <details className="accordion"><summary>{title}</summary><div>{children}</div></details> }
export function Dropdown({ label, children }: { label: string; children: ReactNode }) { return <details className="dropdown"><summary>{label}</summary><div className="dropdown-menu">{children}</div></details> }
export function Tooltip({ label, children }: { label: string; children: ReactNode }) { return <span className="tooltip" data-tooltip={label}>{children}</span> }
export function Loading({ label = 'Loading' }: { label?: string }) { return <div className="state-box" role="status"><span className="spinner" />{label}</div> }
export function EmptyState({ title, children }: { title: string; children?: ReactNode }) { return <div className="state-box empty-state"><span className="state-icon">✦</span><strong>{title}</strong>{children && <p>{children}</p>}</div> }
export function ErrorState({ message, retry }: { message: string; retry?: () => void }) { return <div className="state-box error-state" role="alert"><strong>Something went wrong</strong><p>{message}</p>{retry && <Button variant="secondary" onClick={retry}>Try again</Button>}</div> }
