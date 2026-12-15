/**
 * Application Configuration
 * Centralized configuration for the conMED frontend
 */

// ========================================
// Environment Configuration
// ========================================

export const env = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || '/api',
  appName: 'conMED',
  appVersion: '1.0.0',
  isDevelopment: import.meta.env.DEV,
  isProduction: import.meta.env.PROD,
} as const;

// ========================================
// API Configuration
// ========================================

export const apiConfig = {
  timeout: 30000, // 30 seconds
  retryAttempts: 3,
  retryDelay: 1000,
  endpoints: {
    conDET: '/conDET',
    conEX: '/conEX',
    conJARG: '/conJARG',
    conASK: '/conASK',
    conversations: '/conversations',
    userProfile: '/user/profile',
    userHistory: '/user',
    health: '/health',
  },
} as const;

// ========================================
// UI Configuration
// ========================================

export const uiConfig = {
  // Animation durations (ms)
  animation: {
    fast: 150,
    normal: 200,
    slow: 300,
  },

  // Breakpoints
  breakpoints: {
    sm: 640,
    md: 768,
    lg: 1024,
    xl: 1280,
    '2xl': 1536,
  },

  // Debounce delays
  debounce: {
    search: 300,
    input: 150,
    resize: 100,
  },

  // Pagination
  pagination: {
    defaultPageSize: 20,
    maxPageSize: 100,
  },

  // Chat
  chat: {
    maxMessageLength: 4000,
    typingIndicatorDelay: 500,
    autoScrollThreshold: 100,
    messageBatchSize: 50,
  },

  // Onboarding
  onboarding: {
    steps: [
      'welcome',
      'age-group',
      'country',
      'medical-context',
      'interests',
      'language',
      'review',
    ] as const,
    autoSaveInterval: 5000,
  },

  // Local storage keys
  storageKeys: {
    userProfile: 'conmed_user_profile',
    conversations: 'conmed_conversations',
    currentConversation: 'conmed_current_conversation',
    language: 'conmed_language',
    theme: 'conmed_theme',
    onboardingState: 'conmed_onboarding_state',
    draftMessages: 'conmed_draft_messages',
  },

  // Toast
  toast: {
    defaultDuration: 5000,
    maxVisible: 5,
    position: 'bottom-right' as const,
  },

  // Modal
  modal: {
    closeOnOverlayClick: true,
    closeOnEscape: true,
    trapFocus: true,
  },
} as const;

// ========================================
// Medical Safety Configuration
// ========================================

export const medicalSafetyConfig = {
  // Emergency keywords that trigger urgent notice
  emergencyKeywords: [
    'chest pain',
    'heart attack',
    'stroke',
    'can\'t breathe',
    'difficulty breathing',
    'severe bleeding',
    'unconscious',
    'seizure',
    'overdose',
    'suicide',
    'self-harm',
    'anaphylaxis',
    'allergic reaction',
    'severe allergic',
  ],

  // Disclaimer texts
  disclaimers: {
    general: 'conMED provides general medical information for educational purposes only. It does not replace professional medical advice, diagnosis, or treatment.',
    consultation: 'For personal medical decisions, please consult a qualified healthcare professional.',
    emergency: 'If you may be experiencing a medical emergency, contact your local emergency services immediately.',
    noDiagnosis: 'conMED does not provide medical diagnoses. The information provided is for educational purposes only.',
    noPrescription: 'conMED never prescribes medications or recommends specific dosages. Always follow your healthcare provider\'s instructions.',
  },

  // Safety notice triggers
  safetyTriggers: {
    showGeneralDisclaimer: true,
    showConsultationNotice: true,
    showEmergencyNotice: true,
  },
} as const;

// ========================================
// Feature Flags
// ========================================

export const featureFlags = {
  enableDarkMode: true,
  enableAnalytics: false,
  enableConversationExport: true,
  enableMedicalLibrary: true,
  enableConversationHistory: true,
  enableProfileEditing: true,
  enableLanguageSwitching: true,
  enableMockMode: false,
} as const;

// ========================================
// Default Values
// ========================================

export const defaults = {
  language: 'English' as const,
  ageGroup: 'Adult (26-60)' as const,
  country: '',
  theme: 'light' as const,
  sidebarCollapsed: false,
  messagesPerPage: 50,
  conversationTitleMaxLength: 80,
} as const;

// ========================================
// Validation Rules
// ========================================

export const validation = {
  message: {
    minLength: 1,
    maxLength: 4000,
  },
  conversationTitle: {
    minLength: 1,
    maxLength: 80,
  },
  profile: {
    country: {
      minLength: 1,
      maxLength: 100,
    },
    interests: {
      maxLength: 500,
    },
  },
  onboarding: {
    requiredSteps: ['age-group', 'country', 'language'] as const,
  },
} as const;