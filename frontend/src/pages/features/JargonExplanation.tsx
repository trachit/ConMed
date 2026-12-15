import { FeatureWorkspace } from './FeatureWorkspace'

export function JargonExplanation() {
  return <FeatureWorkspace config={{
    feature: 'conJARG',
    title: 'Translate medical language.',
    intro: 'Get unfamiliar medical terms explained in everyday language. A definition is not a diagnosis or interpretation of your results.',
    label: 'Which term would you like explained?',
    placeholder: 'Type a medical word, phrase, or finding…',
    hint: 'For personal test results, ask your healthcare professional what they mean for you.',
    requestKey: 'jargon',
    resultTitle: 'Plain-language explanation',
  }} />
}
