import { localProfileId, type Profile, type ProfileInput } from './api'
import { AGE_GROUPS, LANGUAGES } from '../types'

export function profileFromInput(input: ProfileInput): Profile {
  const ageGroup = AGE_GROUPS.find((value) => value === input.age_group)
  const language = LANGUAGES.find((value) => value === input.language)
  if (!ageGroup || !language) throw new Error('Choose a valid age group and language before continuing.')
  return {
    id: localProfileId(),
    ageGroup,
    country: input.country,
    language,
    interests: input.interests,
    medicalContext: { conditions: input.conditions, medications: input.medications },
    privacyPreferences: {
      storeConversations: input.privacy_store_conversations,
      analyticsOptIn: input.privacy_analytics_opt_in,
      shareUsageData: input.privacy_share_usage_data,
    },
    onboardingCompleted: true,
  }
}
