import { apiConfig, env, medicalSafetyConfig } from '../config'
import type { Conversation, FeatureType, Message, UserProfile } from '../types'

export type { FeatureType } from '../types'
export type Profile = UserProfile & { id: string; createdAt?: string; updatedAt?: string }
export type { Message, Conversation }

export interface FeatureResult {
  response: string
  emergency?: boolean
  conversation_id?: string | null
  response_time_ms?: number
}

export interface ProfileInput {
  age_group: string
  country: string
  language: string
  interests: string
  conditions: string[]
  medications: string[]
  privacy_store_conversations: boolean
  privacy_analytics_opt_in: boolean
  privacy_share_usage_data: boolean
}

const API_BASE = env.apiBaseUrl.replace(/\/$/, '')

export class ApiError extends Error {
  readonly status?: number

  constructor(message: string, status?: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function request<T>(
  path: string,
  init: RequestInit = {},
  retrySafe = false,
): Promise<T> {
  let lastError: unknown
  for (let attempt = 0; attempt <= (retrySafe ? apiConfig.retryAttempts : 0); attempt += 1) {
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), apiConfig.timeout)
    try {
      const response = await fetch(`${API_BASE}${path}`, {
        ...init,
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json', ...init.headers },
      })
      if (!response.headers.get('content-type')?.includes('application/json')) {
        throw new ApiError(
          'The API backend is not connected. Configure VITE_API_BASE_URL to point to a deployed backend.',
          response.status,
        )
      }
      if (!response.ok) {
        const body = await response.json().catch(() => null) as { detail?: string; error?: string } | null
        throw new ApiError(body?.detail ?? body?.error ?? `Request failed (${response.status})`, response.status)
      }
      return await response.json() as T
    } catch (error) {
      lastError = error instanceof Error && error.name === 'AbortError'
        ? new ApiError('The request timed out. Please try again.')
        : error
      if (attempt === (retrySafe ? apiConfig.retryAttempts : 0) || (lastError instanceof ApiError && lastError.status)) {
        throw lastError
      }
      await new Promise((resolve) => window.setTimeout(resolve, apiConfig.retryDelay * (attempt + 1)))
    } finally {
      window.clearTimeout(timeout)
    }
  }
  throw lastError instanceof Error ? lastError : new ApiError('Unable to reach the conMED service.')
}

export const api = {
  createProfile(input: ProfileInput) {
    return request<{ success: boolean; data: Profile }>(apiConfig.endpoints.userProfile, {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },
  getProfile(profileId?: string) {
    const query = profileId ? `?profile_id=${encodeURIComponent(profileId)}` : ''
    return request<{ success: boolean; data: Profile }>(`${apiConfig.endpoints.userProfile}${query}`, {}, true)
  },
  updateProfile(id: string, input: Partial<ProfileInput>) {
    return request<{ success: boolean; data: Profile }>(`${apiConfig.endpoints.userProfile}/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    })
  },
  listConversations(profileId: string, featureType?: FeatureType) {
    const query = new URLSearchParams({ profile_id: profileId })
    if (featureType) query.set('feature_type', featureType)
    return request<{ success: boolean; data: { conversations: Conversation[] } }>(`${apiConfig.endpoints.conversations}?${query}`, {}, true)
  },
  getConversation(id: string) {
    return request<{ success: boolean; data: Conversation }>(`${apiConfig.endpoints.conversations}/${encodeURIComponent(id)}`, {}, true)
  },
  deleteConversation(id: string) {
    return request<{ success: boolean; message: string }>(`${apiConfig.endpoints.conversations}/${encodeURIComponent(id)}`, { method: 'DELETE' })
  },
  clearHistory(profileId: string) {
    return request<{ success: boolean; message: string }>(`${apiConfig.endpoints.userHistory}/${encodeURIComponent(profileId)}/history`, { method: 'DELETE' })
  },
  submitFeature(feature: FeatureType, input: Record<string, unknown>) {
    return request<FeatureResult>(apiConfig.endpoints[feature], { method: 'POST', body: JSON.stringify(input) })
  },
}

export async function getConversationsForExport(conversations: Conversation[]): Promise<Conversation[]> {
  return Promise.all(conversations.map(async (conversation) => {
    if (conversation.messages || conversation.id.startsWith('local-')) return conversation
    const { data } = await api.getConversation(conversation.id)
    return data
  }))
}

export const SAFETY_DISCLAIMER = medicalSafetyConfig.disclaimers.general

const EMERGENCY_TERMS = [
  /\bchest pain\b/i, /\bheart attack\b/i, /\bstroke\b/i, /\b(can't|cannot|unable to)\s+breathe\b/i,
  /\b(shortness|difficulty|trouble)\s+of breath\b/i, /\bsevere bleeding\b/i, /\bunconscious\b/i,
  /\bseizure\b/i, /\boverdose\b/i, /\bsuicid(e|al)\b/i, /\bself[- ]harm\b/i, /\banaphylaxis\b/i,
  /\bsevere allergic reaction\b/i, /\b(difficulty|trouble)\s+breathing\b/i, /\bcan't\s+breath\b/i,
]

export function detectEmergency(text: string): boolean {
  const lowered = text.toLowerCase()
  return EMERGENCY_TERMS.some((term) => term.test(text))
    || medicalSafetyConfig.emergencyKeywords.some((keyword) => lowered.includes(keyword))
}

export function withDisclaimer(text: string): string {
  return /(?:for informational purposes only|for educational purposes only)/i.test(text)
    ? text
    : `${text}\n\n${SAFETY_DISCLAIMER}`
}

export function localProfileId(): string {
  return `local-${crypto.randomUUID()}`
}
