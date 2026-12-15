import { FeatureWorkspace } from './FeatureWorkspace'

export function SymptomAssessment() {
  return <FeatureWorkspace config={{
    feature: 'conDET',
    title: 'Make sense of what you’re feeling.',
    intro: 'Share symptoms to get general information and learn when it may be important to seek care. This tool cannot diagnose a condition.',
    label: 'What symptoms are you experiencing?',
    placeholder: 'Describe what you’re noticing, when it started, and anything that makes it better or worse…',
    hint: 'Avoid including your name or other identifying details.',
    requestKey: 'symptoms',
    resultTitle: 'Symptom information',
  }} />
}
