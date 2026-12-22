import Resolver from '@forge/resolver'
import { Guard } from './service'
import { briefing } from './briefing'
import { atlassian, getProject, storage } from './forge'
import { labels, message, UserError, type RequestData } from './model'
import { issueKey, numeric } from './validation'
import { previewId, projectLimit, projectionReference } from './impact'

const resolver = new Resolver()
resolver.define<RequestData>('decisionGuard', async ({ context, payload }) => {
  try {
    if (!context.accountId) throw new UserError('Sign in to Jira to check decisions.')
    const ext = context.extension
    const panel = ext?.issue?.id ? numeric(String(ext.issue.id)) : undefined
    const [products, project] = await Promise.all([atlassian(), getProject(String(ext?.project?.id))])
    const guard = new Guard(products, storage, context.accountId, project, panel)
    return { result: await guard.run(payload) }
  } catch (error) {
    return { error: message(error) }
  }
})
export const handler = resolver.getDefinitions()

type Inputs = { issueKey?: string; context?: { issueKey?: string }; maximum?: string; unit?: string; scanReference?: string }
type Invocation = { accountId?: string; principal?: { accountId?: string } }
const actionNames = {
  project: 'assess-linked-issues', issue: 'get-decision-evidence',
  draft: 'preview-correction', impact: 'preview-limit-change',
} as const
async function action(kind: 'project' | 'issue' | 'draft' | 'impact', input: Inputs, context: Invocation) {
    try {
      const actor = context.principal?.accountId ?? context.accountId
      if (!actor) throw new UserError('Run this action as a signed-in Jira user.')
      const products = await atlassian()
      const anchor = await products.issue(issueKey(input.issueKey ?? input.context?.issueKey))
      const guard = new Guard(products, storage, actor, anchor.project)
      const board = await guard.scan(false, kind === 'project' || kind === 'impact' ? undefined : anchor.id)
      const item = board.items.find(i => i.issueId === anchor.id)
      if (kind === 'impact' && !item) throw new UserError('Choose a linked Jira issue with an approved duration rule.')
      const projection = kind === 'impact' ? projectLimit(board, item!, input.maximum ?? '', input.unit ?? '') : undefined
      const reference = projection && input.scanReference ? await projectionReference(projection) : undefined
      const comparison = !reference ? 'unknown' :
        input.scanReference === reference || input.scanReference === previewId(reference) ? 'same' : 'changed'
      const draft = kind === 'draft' && item?.status === 'conflict'
        ? (await guard.draft(anchor.id, item.fingerprint)).text : undefined
      // Static labels only. Keep source content, user input and identifiers out of logs.
      console.info('DecisionGuard Rovo action completed', actionNames[kind], comparison)
      return {
        project: board.project.key, checked: projection?.checked ?? board.checked, unchecked: projection?.excluded ?? board.unchecked,
        truncated: board.truncated, totalLinked: board.total, scanned: board.scanned,
        note: !board.total ? 'No link configured for this scope.' : projection
          ? comparison === 'changed'
            ? 'Hypothetical only. The page, scope or evidence differs from the displayed scan. Cite fresh results and ask the user to rescan.'
            : 'Hypothetical only. No decision or issue was changed. Cite only the projected comparisons.'
          : 'Read only. No changes made.',
        draft, projection, displayedScan: comparison,
        briefing: kind === 'project' ? briefing(board) : undefined,
        // A projection carries its own scoped records and citations.
        findings: projection ? [] : board.items.map(f => ({
          issueKey: f.key, issueUrl: f.issueUrl, pageUrl: f.pageUrl, version: f.version, decisionId: f.decisionId,
          outcome: labels[f.status], reason: f.reason, rule: f.rule?.excerpt, fact: f.fact?.excerpt,
          latestChange: f.change, resolvedOnScan: f.resolved, checked: !!f.checked,
          limitHours: f.limitHours, plannedHours: f.planHours,
          allowedRegions: f.allowedRegions, plannedRegion: f.plannedRegion,
        })),
      }
    } catch (error) { return { error: message(error) } }
}
export function evidence(input: Inputs, context: Invocation) { return action('issue', input, context) }
export function assess(input: Inputs, context: Invocation) { return action('project', input, context) }
export function preview(input: Inputs, context: Invocation) { return action('draft', input, context) }
export function impact(input: Inputs, context: Invocation) { return action('impact', input, context) }
