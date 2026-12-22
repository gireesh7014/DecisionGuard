import { hours } from '../src/compare'
import { previewId, projectionReference, type Projection } from '../src/impact'
import { issueKey } from '../src/validation'
import type { Question } from '../src/model'

export async function changePrompt(key: string, maximum: string, unit: string, displayed: Projection) {
  const value = maximum.trim()
  if (!['hours', 'days'].includes(unit) || hours(value, unit) === undefined || displayed.proposed !== value + ' ' + unit) {
    throw new Error('Check the proposal before opening Rovo.')
  }
  const anchor = issueKey(key)
  const id = previewId(await projectionReference(displayed))
  return `If the limit for ${anchor} changed to ${value} ${unit}, which linked issues would become conflicts and which already exceed it? Check the latest Jira and Confluence evidence against preview ${id}.`
}

export function evidencePrompt(key: string, question: Question = 'explain') {
  const issue = issueKey(key)
  return {
    explain: `Does ${issue} match the approved decision? Show the Jira and Confluence evidence. If there’s a conflict, draft a correction for me to review.`,
    draft: `Draft a correction for ${issue} using the latest approved decision. Cite both sources and leave it for my review.`,
    changes: `What changed in the latest comparison for ${issue}? Use only recorded changes, cite the sources and tell me when there is no verified change.`,
    priority: `Which linked issues in the project containing ${issue} need attention first? List confirmed conflicts first, then gaps in coverage. Cite each available source.`,
    summary: `Prepare a release briefing for the project containing ${issue}. Recheck linked plans now. Show coverage, confirmed conflicts with exact corrections, unchecked work and remaining uncertainty. Cite each available source. Do not approve the release.`,
  }[question]
}
