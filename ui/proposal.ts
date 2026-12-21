import { hours } from '../src/compare'
import { previewId, projectionReference, type Projection } from '../src/impact'
import { issueKey } from '../src/validation'

export async function changePrompt(key: string, maximum: string, unit: string, displayed: Projection) {
  const value = maximum.trim()
  if (!['hours', 'days'].includes(unit) || hours(value, unit) === undefined || displayed.proposed !== value + ' ' + unit) {
    throw new Error('Check the proposal before opening Rovo.')
  }
  const anchor = issueKey(key)
  const id = previewId(await projectionReference(displayed))
  return `If the limit for ${anchor} changed to ${value} ${unit}, which linked issues would become conflicts and which already exceed it? Check the latest Jira and Confluence evidence against preview ${id}.`
}

export function evidencePrompt(key: string) {
  return `Does ${issueKey(key)} match the approved decision? Show the Jira and Confluence evidence. If there’s a conflict, draft a correction for me to review.`
}
