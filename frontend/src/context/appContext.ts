import { createContext } from 'react'
import type { Conversation, Profile } from '../services/api'

export type Theme = 'light' | 'dark'
export type Toast = { id: string; message: string; tone: 'success' | 'error' | 'info' }

export interface AppContextValue {
  profile: Profile | null
  conversations: Conversation[]
  theme: Theme
  toasts: Toast[]
  setProfile: (profile: Profile) => Promise<void>
  updateProfile: (profile: Profile) => Promise<void>
  refreshConversations: () => Promise<void>
  recordConversation: (conversation: Conversation) => void
  removeConversation: (id: string) => Promise<void>
  clearHistory: () => Promise<void>
  toggleTheme: () => void
  toast: (message: string, tone?: Toast['tone']) => void
  dismissToast: (id: string) => void
}

export const AppContext = createContext<AppContextValue | null>(null)
