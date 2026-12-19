import { compare, hash } from './compare'
import { choices } from './parser'
import { issueKey, numeric, pageId } from './validation'
import { LIMIT, message, UserError } from './model'
import type { Board, Draft, Finding, Inspection, Issue, Link, Output, Page, Project, Receipt, RequestData } from './model'

export interface Store {
  get<T>(key: string): Promise<T | undefined>
  set(key: string, value: unknown): Promise<void>
  claim(key: string, value: unknown, temporary?: boolean): Promise<boolean>
  remove(key: string): Promise<void>
}
export interface Products {
  origin: string
  issue(id: string): Promise<Issue>
  page(id: string): Promise<Page>
  permission(id: string, action: 'EDIT_ISSUES' | 'ADD_COMMENTS'): Promise<boolean>
  post(id: string, text: string): Promise<string>
  find(id: string, text: string, actor: string): Promise<string | undefined>
}
type History = { last: Finding; open: boolean; resolved: boolean }
type Attempt = { actor: string; commentId?: string }
const changed = 'The evidence has changed or is unavailable. Rescan before reviewing another comment.'

function describeChange(last: Finding | undefined, current: Finding) {
  if (!last?.checked || !current.checked) return undefined
  const changes: string[] = []
  if (last.ruleHash !== current.ruleHash) {
    changes.push(`Approved rule changed from ${last.rule!.cells.slice(5).join(' ')} to ${current.rule!.cells.slice(5).join(' ')}.`)
  }
  if (last.factHash !== current.factHash) {
    changes.push(`Jira plan changed from ${last.fact!.cells.slice(3).join(' ')} to ${current.fact!.cells.slice(3).join(' ')}.`)
  }
  return changes.join(' ') || undefined
}

export class Guard {
  private prefix: string
  constructor(private products: Products, private db: Store, private actor: string,
    private project: Project, private panel?: string) {
    if (!actor) throw new UserError('Sign in to Atlassian to run DecisionGuard.')
    this.prefix = 'dg:' + numeric(project.id) + ':'
  }
  private async links() { return (await this.db.get<Link[]>(this.prefix + 'links')) ?? [] }
  private async issue(id: string) {
    const issue = await this.products.issue(id)
    if (issue.project.id !== this.project.id || (this.panel && this.panel !== issue.id)) {
      throw new UserError('Choose an issue in the current Jira project and view.')
    }
    return issue
  }
  private async targets(input: string) {
    if (typeof input !== 'string' || input.length > 300) throw new UserError('Enter up to four Jira keys.')
    const keys = [...new Set(input.trim().split(/[\s,]+/).map(issueKey))]
    if (keys.length > LIMIT || (this.panel && keys.length !== 1)) throw new UserError('Choose up to four issues in the project or one in the issue panel.')
    const issues: Issue[] = []
    for (let i = 0; i < keys.length; i += 2) {
      issues.push(...await Promise.all(keys.slice(i, i + 2).map(key => this.issue(key))))
    }
    return [...new Map(issues.map(issue => [issue.id, issue])).values()]
  }
  private async editLinks(issues: Issue[], source?: Pick<Link, 'pageId' | 'decisionId'>) {
    for (const issue of issues) {
      if (!await this.products.permission(issue.id, 'EDIT_ISSUES')) {
        throw new UserError(`You need Edit Issues permission on ${issue.key}. No links changed.`)
      }
    }
    const lock = this.prefix + 'updating'
    if (!await this.db.claim(lock, { actor: this.actor }, true)) throw new UserError('Another edit is in progress. Retry shortly.')
    try {
      const others = (await this.links()).filter(item => !issues.some(issue => item.issueId === issue.id))
      if (source && others.length + issues.length > LIMIT) throw new UserError('Four issues per project. Unlink an issue to make room.')
      if (source) others.push(...issues.map(issue => ({issueId: issue.id, ...source})))
      await this.db.set(this.prefix + 'links', others)
    } finally { await this.db.remove(lock) }
  }
  async inspect(key: string, page: string): Promise<Inspection> {
    const issues = await this.targets(key)
    const source = await this.products.page(pageId(page, this.products.origin))
    const ids = choices(source.doc)
    if (!ids.length) throw new UserError('No decision table found. Copy the template into a native Confluence table and publish it.')
    return { issues: issues.map(({key, title}) => ({key, title})), page: source.title, pageId: source.id, version: source.version, ids }
  }
  private async evaluate(link: Link, record: boolean, pages: Map<string, Promise<Page>>): Promise<Finding> {
    let issue: Issue | undefined
    let source: Page
    const scanned = new Date().toISOString()
    try {
      issue = await this.issue(link.issueId)
      if (!pages.has(link.pageId)) pages.set(link.pageId, this.products.page(link.pageId))
      source = await pages.get(link.pageId)!
    } catch (error) {
      // No cached titles, excerpts, page IDs or decision IDs on a failed source read.
      return {
        id: await hash(['inaccessible', link.issueId]), issueId: issue?.id ?? '', key: issue?.key ?? '',
        title: issue?.title ?? 'Restricted or missing Jira issue', issueUrl: issue?.url ?? '',
        updated: issue?.updated ?? '', status: 'unavailable', reason: message(error), checked: 0,
        unchecked: 1, ruleHash: '', factHash: '', check: '', fingerprint: '', scanned,
        resolved: false, priorConflict: false, freshness: 'unknown',
      }
    }
    const result = await compare(issue, source, link.decisionId)
    const id = await hash([issue.id, source.id, result.check])
    const fingerprint = await hash([id, issue.key, result.ruleHash, result.factHash])
    const storageKey = this.prefix + 'scan:' + id
    const history = await this.db.get<History>(storageKey)
    const priorConflict = Boolean(history?.open)
    const resolved = result.status === 'pass' && Boolean(history?.resolved || (record && priorConflict))
    const finding: Finding = {
      ...result, ...link, id, key: issue.key, title: issue.title, issueUrl: issue.url,
      pageTitle: source.title, pageUrl: source.url, version: source.version, updated: issue.updated,
      fingerprint, scanned, resolved, priorConflict,
      freshness: history && history.last.fingerprint !== fingerprint ? 'changed' : 'current',
    }
    finding.change = describeChange(history?.last, finding)
    if (record) {
      await this.db.set(storageKey, {
        last: finding,
        open: result.status === 'conflict' || (priorConflict && !result.checked),
        resolved: result.checked ? resolved : history?.resolved ?? false,
      })
    }
    return finding
  }
  async scan(record: boolean, only = this.panel): Promise<Board> {
    const all = (await this.links()).filter(l => !only || l.issueId === only)
    const limited = all.slice(0, LIMIT)
    const pages = new Map<string, Promise<Page>>()
    const items: Finding[] = []
    for (let i = 0; i < limited.length; i += 2) {
      items.push(...await Promise.all(limited.slice(i, i + 2).map(l => this.evaluate(l, record, pages))))
    }
    const checked = items.reduce((n, item) => n + item.checked, 0)
    const issueKey = this.panel ? (await this.issue(this.panel)).key : undefined
    return { project: this.project, issueKey, items, total: all.length, checked, unchecked: all.length - checked,
      truncated: all.length - limited.length, scanned: new Date().toISOString() }
  }
  async draft(id: string, fingerprint?: string): Promise<Draft> {
    const link = (await this.links()).find(l => l.issueId === numeric(id))
    if (!link) throw new UserError('Link this issue to a decision first.')
    const f = await this.evaluate(link, false, new Map())
    if (f.status !== 'conflict' || !f.rule || !f.fact || (fingerprint !== undefined && f.fingerprint !== fingerprint)) {
      throw new UserError(changed)
    }
    const [, , subject, attr, , max, unit] = f.rule.cells
    const [, , , value, plannedUnit] = f.fact.cells
    const operation = await hash(['comment', this.prefix, f.fingerprint])
    const text = [
      `DecisionGuard · Correction plan for ${f.key}`,
      f.allowedRegions
        ? `Approved ${f.decisionId} · ${subject} / ${attr} must be one of ${max}.`
        : `Approved ${f.decisionId} · ${subject} / ${attr} must be at most ${max} ${unit}.`,
      `Jira currently specifies ${f.plannedRegion ?? (value + ' ' + plannedUnit)}. ${f.reason}`,
      `Next step — update the Implementation facts row to ${f.allowedRegions ? 'an approved region such as ' + f.allowedRegions[0] : max + ' ' + unit + ' or less'}, align the implementation, then rescan in DecisionGuard.`,
      `Decision: ${f.pageUrl}`,
      `Issue: ${f.issueUrl}`,
      `Review ID: ${operation.slice(0, 16)}`,
    ].join('\n')
    return { issueId: f.issueId, fingerprint: f.fingerprint, operation, text }
  }
  private async submit(input: Draft, reconcile: boolean): Promise<Receipt> {
    const { issueId, fingerprint, operation, text } = await this.draft(input.issueId, input.fingerprint)
    if (!input.fingerprint || input.fingerprint !== fingerprint || input.operation !== operation || input.text !== text) {
      throw new UserError(changed)
    }
    const key = this.prefix + 'post:' + operation
    const receipt = async (commentId: string): Promise<Receipt> => {
      const issue = await this.issue(issueId)
      return { operation, commentId, url: issue.url + '?focusedCommentId=' + numeric(commentId) }
    }
    const uncertain = { operation, uncertain: true }
    if (!reconcile && !await this.products.permission(issueId, 'ADD_COMMENTS')) {
      throw new UserError('You need Add Comments permission on this Jira issue.')
    }
    // Only the winner of an atomic create may call Jira. The claim survives timeouts.
    if (reconcile || !await this.db.claim(key, { actor: this.actor })) {
      const attempt = await this.db.get<Attempt>(key)
      if (!attempt) throw new UserError('No submission was recorded. Review the draft again.')
      if (attempt.commentId) return receipt(attempt.commentId)
      try {
        const found = await this.products.find(issueId, text, attempt.actor)
        if (!found) return uncertain
        await this.db.set(key, { ...attempt, commentId: found })
        return receipt(found)
      } catch { return uncertain }
    }
    try {
      const commentId = numeric(await this.products.post(issueId, text))
      await this.db.set(key, { actor: this.actor, commentId })
      return await receipt(commentId)
    } catch (error) {
      if (error instanceof RejectedWrite) {
        await this.db.remove(key)
        throw error
      }
      return uncertain
    }
  }
  async run(request: RequestData): Promise<Output> {
    switch (request.op) {
      case 'scan': return this.scan(true)
      case 'inspect': return this.inspect(request.key, request.page)
      case 'link': {
        const issues = await this.targets(request.key)
        const page = await this.products.page(pageId(request.page, this.products.origin))
        if (!choices(page.doc).includes(request.decisionId)) throw new UserError('Reload the page and select a current decision ID.')
        await this.editLinks(issues, { pageId: page.id, decisionId: request.decisionId })
        return this.scan(true)
      }
      case 'unlink':
        await this.editLinks([await this.issue(numeric(request.issueId))])
        return this.scan(true)
      case 'preview': return this.draft(request.issueId, request.fingerprint)
      case 'post':
      case 'reconcile': return this.submit(request.draft, request.op === 'reconcile')
      default: throw new UserError('Unknown action.')
    }
  }
}
export class RejectedWrite extends UserError {}
