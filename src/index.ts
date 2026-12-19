import Resolver from '@forge/resolver'
import { Guard } from './service'
import { atlassian, getProject, storage } from './forge'
import { labels, message, UserError, type RequestData } from './model'
import { issueKey, numeric } from './validation'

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

type Inputs = { issueKey?: string; context?: { issueKey?: string } }
type Invocation = { accountId?: string }
function action(kind: 'project' | 'issue' | 'draft') {
  return async (input: Inputs, context: Invocation) => {
    try {
      if (!context.accountId) throw new UserError('Run this action as a signed-in Jira user.')
      const products = await atlassian()
      const anchor = await products.issue(issueKey(input.issueKey ?? input.context?.issueKey))
      const guard = new Guard(products, storage, context.accountId, anchor.project)
      const board = await guard.scan(false, kind === 'project' ? undefined : anchor.id)
      const item = board.items[0]
      const draft = kind === 'draft' && item?.status === 'conflict'
        ? (await guard.draft(anchor.id, item.fingerprint)).text : undefined
      return {
        project: board.project.key, checked: board.checked, unchecked: board.unchecked,
        truncated: board.truncated, totalLinked: board.total, scanned: board.scanned,
        note: !item ? 'No link configured for this scope.' : 'Read only. No changes made.',
        draft,
        findings: board.items.map(f => ({
          issueKey: f.key, issueUrl: f.issueUrl, pageUrl: f.pageUrl, version: f.version, decisionId: f.decisionId,
          outcome: labels[f.status], reason: f.reason, rule: f.rule?.excerpt, fact: f.fact?.excerpt,
          limitHours: f.limitHours, plannedHours: f.planHours,
          allowedRegions: f.allowedRegions, plannedRegion: f.plannedRegion,
        })),
      }
    } catch (error) { return { error: message(error) } }
  }
}
export const evidence = action('issue')
export const assess = action('project')
export const preview = action('draft')
