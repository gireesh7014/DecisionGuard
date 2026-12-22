import { checkExample } from './examples'
import { sampleFact, sampleRule } from '../src/templates'

export const scenarios = [
  { project: 'RED', initial: '30', next: '14', plans: ['50', '10', '25', '7'], edited: 0, correction: '12' },
  { project: 'BLUE', initial: '20', next: '10', plans: ['6', '16', '8', '45'], edited: 3, correction: '9' },
]
export const questions = ['Which ticket exceeds the approved limit?', 'Which ticket newly exceeds the proposed limit?',
  'After the change and correction, which ticket still exceeds the limit?']

export async function trialCase(index: number, step: number) {
  const scenario = scenarios[index]
  const { project, initial, next, plans, edited, correction } = scenario
  const rule = step === 0 ? initial : next
  const rows = await Promise.all(plans.map(async (days, i) => {
    const key = project + '-' + (i + 1)
    const value = step === 2 && i === edited ? correction : days
    const compare = (max: string) => checkExample({ name: key, rule: [...sampleRule.slice(0,5), max, 'days'], fact: sampleFact(value) })
    const [before, current] = await Promise.all([compare(initial), compare(rule)])
    const conflict = current.status === 'conflict'
    const newly = conflict && step === 1 && before.status === 'pass'
    return { key, value, label: newly ? 'New conflict' : conflict ? 'Conflict' : 'Matches rule',
      answer: step === 1 ? newly : conflict }
  }))
  const context = ['Approved maximum ' + initial + ' days.',
    'Approved maximum ' + initial + ' days. Proposed maximum ' + next + ' days.',
    'New maximum ' + next + ' days. ' + rows[edited].key + ' changed from ' + plans[edited] + ' to ' + correction + ' days.'][step]
  return { rows, context, question: questions[step] }
}
