import { FeatureWorkspace } from './FeatureWorkspace'

export function TreatmentExplanation() {
  return <FeatureWorkspace config={{
    feature: 'conEX',
    title: 'Know more about your care.',
    intro: 'Learn general information about a treatment, medication, or procedure—and prepare questions for your care team.',
    label: 'What treatment would you like to understand?',
    placeholder: 'Enter the name of a treatment, medication, or procedure…',
    hint: 'Never change or stop treatment based on general information.',
    requestKey: 'treatment',
    resultTitle: 'Treatment overview',
  }} />
}
