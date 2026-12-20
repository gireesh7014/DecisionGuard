import { hours } from '../src/compare'
import { projectionReference, type Projection } from '../src/impact'
import { issueKey } from '../src/validation'

export async function changePrompt(key: string, maximum: string, unit: string, displayed: Projection) {
  const value = maximum.trim()
  if (!['hours', 'days'].includes(unit) || hours(value, unit) === undefined || displayed.proposed !== value + ' ' + unit) {
    throw new Error('Check the proposal before opening Rovo.')
  }
  const input = { issueKey: issueKey(key), maximum: value, unit, scanReference: await projectionReference(displayed) }
  return [
    'Call preview-limit-change using exactly these inputs ' + JSON.stringify(input) + '.',
    'Explain the hypothetical, read-only result. Separate newly conflicting issues from continuing conflicts.',
    'Report checked and excluded counts. Cite the Confluence decision and Jira issues from the fresh tool result.',
    'If displayedScan changed, explain that evidence or scope changed and ask me to rescan.',
    'If the tool cannot verify the proposal, report that instead of guessing.',
  ].join(' ')
}
