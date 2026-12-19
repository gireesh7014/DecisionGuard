export const RULE = ['decisionId', 'status', 'subject', 'attribute', 'operator', 'value', 'unit']
export const FACT = ['decisionId', 'subject', 'attribute', 'plannedValue', 'unit']
export const sampleRule = ['DATA-04', 'approved', 'customer_export', 'retention', '<=', '30', 'days']
export function sampleFact(value = '90', subject = 'customer_export') {
  return ['DATA-04', subject, 'retention', value, 'days']
}
