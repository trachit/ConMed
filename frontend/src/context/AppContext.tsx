import { useCallback, useEffect, useMemo, useState } from 'react'
import { api, type Conversation, type Profile, type ProfileInput } from '../services/api'
import { uiConfig } from '../config'
import { AppContext, type Theme, type Toast } from './appContext'

const PROFILE_KEY = uiConfig.storageKeys.userProfile
const CONVERSATIONS_KEY = uiConfig.storageKeys.conversations
const THEME_KEY = uiConfig.storageKeys.theme

function profileInput(profile: Profile): ProfileInput {
  return {
    age_group: profile.ageGroup,
    country: profile.country,
    language: profile.language,
    interests: profile.interests,
    conditions: profile.medicalContext.conditions,
    medications: profile.medicalContext.medications,
    privacy_store_conversations: profile.privacyPreferences.storeConversations,
    privacy_analytics_opt_in: profile.privacyPreferences.analyticsOptIn,
    privacy_share_usage_data: profile.privacyPreferences.shareUsageData,
  }
}
function readStorage<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(key)
    return saved ? JSON.parse(saved) as T : fallback
  } catch {
    return fallback
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfileState] = useState<Profile | null>(() => readStorage(PROFILE_KEY, null))
  const [conversations, setConversations] = useState<Conversation[]>(() => readStorage(CONVERSATIONS_KEY, []))
  const [theme, setTheme] = useState<Theme>(() => readStorage(THEME_KEY, 'light'))
  const [toasts, setToasts] = useState<Toast[]>([])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem(THEME_KEY, JSON.stringify(theme))
  }, [theme])

  useEffect(() => {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile))
  }, [profile])

  useEffect(() => {
    localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(conversations))
  }, [conversations])

  const toast = useCallback((message: string, tone: Toast['tone'] = 'info') => {
    const id = crypto.randomUUID()
    setToasts((current) => [...current, { id, message, tone }])
    window.setTimeout(() => setToasts((current) => current.filter((item) => item.id !== id)), 4500)
  }, [])

  const dismissToast = useCallback((id: string) => {
    setToasts((current) => current.filter((item) => item.id !== id))
  }, [])

  const setProfile = useCallback(async (next: Profile) => {
    let saved = next
    try {
      const { data } = await api.createProfile(profileInput(next))
      saved = data
    } catch {
      saved = next
      toast('Saved on this device. The backend is currently unavailable.', 'info')
    }
    setProfileState(saved)
  }, [toast])

  const updateProfile = useCallback(async (next: Profile) => {
    setProfileState(next)
    if (next.id.startsWith('local-')) {
      try {
        const { data } = await api.createProfile(profileInput(next))
        setProfileState(data)
      } catch {
        toast('Profile saved locally. Changes could not be synced to the backend.', 'info')
      }
      return
    }
    try {
      const { data } = await api.updateProfile(next.id, profileInput(next))
      setProfileState(data)
    } catch {
      toast('Profile saved locally. Changes could not be synced to the backend.', 'info')
    }
  }, [toast])

  const refreshConversations = useCallback(async () => {
    if (!profile || profile.id.startsWith('local-')) return
    try {
      const { data } = await api.listConversations(profile.id)
      setConversations(data.conversations)
    } catch {
      toast('Could not refresh conversation history. Showing saved items on this device.', 'info')
    }
  }, [profile, toast])

  const recordConversation = useCallback((conversation: Conversation) => {
    setConversations((items) => [conversation, ...items.filter((item) => item.id !== conversation.id)])
  }, [])

  const removeConversation = useCallback(async (id: string) => {
    try {
      await api.deleteConversation(id)
    } catch {
      if (!id.startsWith('local-')) throw new Error('Could not delete this conversation from the backend.')
    }
    setConversations((items) => items.filter((item) => item.id !== id))
  }, [])

  const clearHistory = useCallback(async () => {
    if (profile && !profile.id.startsWith('local-')) await api.clearHistory(profile.id)
    setConversations([])
  }, [profile])

  const value = useMemo(() => ({
    profile, conversations, theme, toasts, setProfile, updateProfile, refreshConversations, recordConversation,
    removeConversation, clearHistory, toggleTheme: () => setTheme((current) => current === 'light' ? 'dark' : 'light'),
    toast, dismissToast,
  }), [profile, conversations, theme, toasts, setProfile, updateProfile, refreshConversations, recordConversation, removeConversation, clearHistory, toast, dismissToast])

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}
