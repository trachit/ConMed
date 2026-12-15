/**
 * Core Type Definitions for conMED
 * Shared across the entire application
 */

// ========================================
// User & Profile Types
// ========================================

export type AgeGroup =
  | 'Child (0-12)'
  | 'Teen (13-17)'
  | 'Young adult (18-25)'
  | 'Adult (26-60)'
  | 'Older adult (60+)';

export type Language =
  | 'English'
  | 'Spanish'
  | 'French'
  | 'German'
  | 'Chinese'
  | 'Mandarin Chinese'
  | 'Japanese'
  | 'Korean'
  | 'Vietnamese'
  | 'Hindi'
  | 'Arabic'
  | 'Portuguese'
  | 'Russian';

export const AGE_GROUPS: readonly AgeGroup[] = [
  'Child (0-12)',
  'Teen (13-17)',
  'Young adult (18-25)',
  'Adult (26-60)',
  'Older adult (60+)',
];

export const LANGUAGES: readonly Language[] = [
  'English',
  'Spanish',
  'French',
  'German',
  'Chinese',
  'Mandarin Chinese',
  'Japanese',
  'Korean',
  'Vietnamese',
  'Hindi',
  'Arabic',
  'Portuguese',
  'Russian',
];

export interface MedicalContext {
  conditions: string[];
  medications: string[];
}

export interface UserProfile {
  ageGroup: AgeGroup;
  country: string;
  interests: string;
  language: Language;
  medicalContext: MedicalContext;
  onboardingCompleted: boolean;
  onboardingCompletedAt?: string;
  privacyPreferences: PrivacyPreferences;
}

export interface PrivacyPreferences {
  storeConversations: boolean;
  analyticsOptIn: boolean;
  shareUsageData: boolean;
}

// ========================================
// Conversation & Message Types
// ========================================

export type MessageRole = 'user' | 'assistant' | 'system';

export interface Message {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: string;
  metadata?: MessageMetadata;
}

export interface MessageMetadata {
  language?: Language;
  model?: string;
  tokensUsed?: number;
  responseTime?: number;
  structuredResponse?: StructuredMedicalResponse;
  emergencyNotice?: boolean;
}

export interface StructuredMedicalResponse {
  type: 'explanation' | 'terminology' | 'treatment' | 'condition' | 'prevention' | 'medication';
  sections: ResponseSection[];
  disclaimer: string;
  sources?: Source[];
  emergencyNotice?: boolean;
}

export interface ResponseSection {
  id: string;
  title: string;
  content: string;
  collapsible?: boolean;
  collapsedByDefault?: boolean;
  icon?: string;
}

export interface Source {
  title: string;
  url: string;
  type: 'medical_guideline' | 'research_paper' | 'health_organization' | 'educational';
}

// ========================================
// Conversation Types
// ========================================

export interface Conversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messageCount: number;
  lastMessagePreview?: string | null;
  language: Language;
  featureType: FeatureType;
  tags?: string[];
  messages?: Message[];
}

export type FeatureType = 'conDET' | 'conEX' | 'conJARG' | 'conASK';

export interface ConversationWithMessages extends Conversation {
  messages: Message[];
}

// ========================================
// API Types
// ========================================

export interface ApiRequestConfig {
  baseUrl: string;
  timeout: number;
  headers: Record<string, string>;
}

export interface ChatRequest {
  message: string;
  conversationId?: string;
  context: UserProfile;
  language: Language;
}

export interface ChatResponse {
  message: Message;
  conversationId: string;
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
  statusCode: number;
}

// ========================================
// Medical Library Types
// ========================================

export type MedicalCategory =
  | 'terminology'
  | 'conditions'
  | 'treatments'
  | 'prevention'
  | 'medications'
  | 'lab-results'
  | 'anatomy'
  | 'first-aid';

export interface MedicalTopic {
  id: string;
  title: string;
  summary: string;
  category: MedicalCategory;
  tags: string[];
  language: Language;
  content: string;
  relatedTopics: string[];
  lastReviewed: string;
  sources: Source[];
}

export interface MedicalTopicSearchParams {
  query?: string;
  category?: MedicalCategory;
  language?: Language;
  tags?: string[];
  limit?: number;
  offset?: number;
}

// ========================================
// Onboarding Types
// ========================================

export type OnboardingStep =
  | 'welcome'
  | 'age-group'
  | 'country'
  | 'medical-context'
  | 'interests'
  | 'language'
  | 'review'
  | 'complete';

export interface OnboardingState {
  currentStep: OnboardingStep;
  completedSteps: OnboardingStep[];
  data: Partial<UserProfile>;
  isSubmitting: boolean;
  error?: string;
}

export interface OnboardingStepConfig {
  step: OnboardingStep;
  title: string;
  description: string;
  optional: boolean;
  icon: string;
}

// ========================================
// UI State Types
// ========================================

export type LoadingState = 'idle' | 'loading' | 'success' | 'error';

export interface AsyncState<T> {
  data: T | null;
  state: LoadingState;
  error: ApiError | null;
}

export interface Toast {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message?: string;
  duration?: number;
  action?: ToastAction;
}

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ModalState {
  isOpen: boolean;
  type?: string;
  data?: Record<string, unknown>;
  onConfirm?: () => void | Promise<void>;
  onCancel?: () => void;
}

// ========================================
// Navigation Types
// ========================================

export type NavSection =
  | 'dashboard'
  | 'chat'
  | 'library'
  | 'history'
  | 'profile'
  | 'settings';

export interface NavItem {
  section: NavSection;
  label: string;
  icon: string;
  badge?: number;
  disabled?: boolean;
}

// ========================================
// Component Props Types
// ========================================

export interface BaseComponentProps {
  className?: string;
  'data-testid'?: string;
}

export interface ButtonProps extends BaseComponentProps {
  variant: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  onClick?: () => void | Promise<void>;
  type?: 'button' | 'submit' | 'reset';
  children: React.ReactNode;
}

export interface InputProps extends BaseComponentProps {
  label?: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  type?: 'text' | 'email' | 'password' | 'number' | 'tel' | 'url';
  error?: string;
  helperText?: string;
  disabled?: boolean;
  required?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  autoComplete?: string;
}

export interface TextareaProps extends BaseComponentProps {
  label?: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  helperText?: string;
  disabled?: boolean;
  required?: boolean;
  rows?: number;
  minRows?: number;
  maxRows?: number;
  autoResize?: boolean;
}

export interface SelectProps extends BaseComponentProps {
  label?: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  error?: string;
  helperText?: string;
  disabled?: boolean;
  required?: boolean;
  searchable?: boolean;
}

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
  group?: string;
}

export interface CardProps extends BaseComponentProps {
  variant?: 'default' | 'elevated' | 'outlined';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  hoverable?: boolean;
  children: React.ReactNode;
  onClick?: () => void;
}

export interface BadgeProps extends BaseComponentProps {
  variant: 'default' | 'success' | 'warning' | 'error' | 'info';
  size: 'sm' | 'md';
  children: React.ReactNode;
}

export interface AvatarProps extends BaseComponentProps {
  src?: string;
  alt?: string;
  name?: string;
  size: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  status?: 'online' | 'away' | 'busy' | 'offline';
}

export interface TooltipProps extends BaseComponentProps {
  content: React.ReactNode;
  position?: 'top' | 'bottom' | 'left' | 'right';
  children: React.ReactNode;
  delay?: number;
}

export interface DropdownProps extends BaseComponentProps {
  trigger: React.ReactNode;
  items: DropdownItem[];
  position?: 'bottom-start' | 'bottom-end' | 'top-start' | 'top-end';
  onSelect?: (item: DropdownItem) => void;
}

export interface DropdownItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  disabled?: boolean;
  divider?: boolean;
  danger?: boolean;
}

export interface TabsProps extends BaseComponentProps {
  tabs: TabItem[];
  activeTab: string;
  onChange: (tabId: string) => void;
  variant?: 'line' | 'enclosed' | 'soft';
}

export interface TabItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  disabled?: boolean;
  badge?: number;
}

export interface AccordionProps extends BaseComponentProps {
  items: AccordionItem[];
  allowMultiple?: boolean;
  defaultOpen?: string[];
}

export interface AccordionItem {
  id: string;
  title: string;
  content: React.ReactNode;
  icon?: React.ReactNode;
  disabled?: boolean;
}

export interface EmptyStateProps extends BaseComponentProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: ButtonProps;
  secondaryAction?: ButtonProps;
}

export interface LoadingStateProps extends BaseComponentProps {
  size?: 'sm' | 'md' | 'lg';
  label?: string;
  overlay?: boolean;
}

export interface ErrorStateProps extends BaseComponentProps {
  title: string;
  message: string;
  action?: ButtonProps;
  icon?: React.ReactNode;
}