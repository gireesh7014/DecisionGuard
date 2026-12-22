import { editProjectLinks, readProjectLinks, type LinkStore } from './links'
import { compare, hash } from './compare'
import { attachMonitoring, configureMonitoring } from './monitor'
import { choices } from './parser'
import { issueKey, numeric, pageId } from './validation'
import { labels, LIMIT, LINK_BATCH, READ_CONCURRENCY, message, UserError, type Milestone, type Timeline } from './model'
import { makeForecast, sameScope, verifyForecast, type Snapshot } from './forecast'
import type { Board, Draft, Finding, Inspection, Issue, Link, Output, Page, Project, Receipt, RequestData } from './model'

export interface Store extends LinkStore {
  set(key: string, value: unknown): Promise<void>
  claim(key: string, value: unknown): Promise<boolean>
  remove(key: string): Promise<void>
}
export interface Products {
  origin: string
  issue(id: string): Promise<Issue>
  page(id: string): Promise<Page>
  administer?(projectId: string): Promise<boolean>
  permission(id: string, action: 'EDIT_ISSUES' | 'ADD_COMMENTS'): Promise<boolean>
  post(id: string, text: string): Promise<string>
  find(id: string, textHash: string, actor: string, commentId?: string): Promise<string | undefined>
}
type History = { last: Finding; open: boolean; resolved: boolean; events?: Milestone[] }
type Posted = { time: string; textHash: string; commentId: string }
type Verification = { snapshotId: string; time: string }
type Attempt = {
  actor: string; issueId: string; fingerprint: string; textHash: string; commentId?: string
}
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

function milestones(history: History | undefined, f: Finding) {
  const events = [...(history?.events ?? [])]
  const last = history?.last
  const add = (title: string, detail: string) => events.push({ time: f.scanned, title, detail })
  if (!last || !events.length) {
    const initial = last ?? f
    events.push({ time: initial.scanned, title: 'First recorded check',
      detail: `Confluence v${initial.version} · ${labels[initial.status]}. ${initial.reason}` })
  }
  if (last && last.fingerprint !== f.fingerprint) {
    if (last.ruleHash !== f.ruleHash) add('Decision row changed', `Confluence v${last.version} → v${f.version}`)
    add(f.resolved && last.status !== 'pass' ? 'Resolution verified' : labels[f.status], f.change ?? f.reason)
  }
  return events.slice(-12)
}

// Bound concurrent product calls, retaining input order even when requests finish out of order.
async function batches<T, U>(values: T[], read: (value: T) => Promise<U>) {
  const results: U[] = []
  for (let i = 0; i < values.length; i += READ_CONCURRENCY) {
    results.push(...await Promise.all(values.slice(i, i + READ_CONCURRENCY).map(read)))
  }
  return results
}

export class Guard {
  private prefix: string
  constructor(private products: Products, private db: Store, private actor: string,
    private project: Project, private panel?: string) {
    if (!actor) throw new UserError('Sign in to Atlassian to run DecisionGuard.')
    this.prefix = 'dg:' + numeric(project.id) + ':'
  }
  private links() { return readProjectLinks(this.db, this.prefix + 'links') }
  private async personalKey(name: string) {
    return this.prefix + name + ':' + await hash(this.actor)
  }
  private async issue(id: string) {
    const issue = await this.products.issue(id)
    if (issue.project.id !== this.project.id || (this.panel && this.panel !== issue.id)) {
      throw new UserError('Choose an issue in the current Jira project and view.')
    }
    return issue
  }
  private async targets(input: string) {
    if (typeof input !== 'string' || input.length > LINK_BATCH * 70) throw new UserError(`Enter up to ${LINK_BATCH} Jira keys.`)
    const keys = [...new Set(input.trim().split(/[\s,]+/).map(issueKey))]
    if (keys.length > LINK_BATCH || (this.panel && keys.length !== 1)) throw new UserError(`Choose up to ${LINK_BATCH} issues in the project or one in the issue panel.`)
    const issues = await batches(keys, key => this.issue(key))
    return [...new Map(issues.map(issue => [issue.id, issue])).values()]
  }
  private async editLinks(issues: Issue[], version: number, source?: Pick<Link, 'pageId' | 'decisionId'>) {
    const permissions = await batches(issues, issue => this.products.permission(issue.id, 'EDIT_ISSUES'))
    const denied = issues.find((_, i) => !permissions[i])
    if (denied) throw new UserError(`You need Edit Issues permission on ${denied.key}. No links changed.`)
    const linkNotice = await editProjectLinks(this.db, this.prefix + 'links', version, issues.map(i => i.id), source)
    // Do not record a second scan on an unconfirmed write. Read failures must propagate.
    const board = await this.scan(!linkNotice)
    return linkNotice ? { ...board, linkNotice } : board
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
    if (!record && history?.last.fingerprint === fingerprint) finding.change = history.last.change
    if (record) {
      await this.db.set(storageKey, {
        last: finding,
        events: milestones(history, finding),
        open: result.status === 'conflict' || (priorConflict && !result.checked),
        resolved: result.checked ? resolved : history?.resolved ?? false,
      })
    }
    return finding
  }
  async scan(record: boolean, only = this.panel): Promise<Board> {
    const { links, version: linkVersion } = await this.links()
    const all = links.filter(l => !only || l.issueId === only)
    const limited = all.slice(0, LIMIT)
    const pages = new Map<string, Promise<Page>>()
    const items = await batches(limited, link => this.evaluate(link, record, pages))
    const checked = items.reduce((n, item) => n + item.checked, 0)
    const issueKey = this.panel ? (await this.issue(this.panel)).key : undefined
    const board: Board = { linkVersion, project: this.project, issueKey, items, total: all.length, checked, unchecked: all.length - checked,
      truncated: all.length - limited.length, scanned: new Date().toISOString() }
    if (!only && record) {
      const snapshot = await this.db.get<Snapshot>(await this.personalKey('forecast'))
      if (snapshot) {
        board.forecast = await verifyForecast(board, snapshot)
        if (board.forecast.state === 'verified') {
          // A personal timestamp lives separately so a rescan cannot overwrite a newer proposal.
          const key = await this.personalKey('verified')
          const snapshotId = await hash(snapshot)
          const prior = await this.db.get<Verification>(key)
          if (prior?.snapshotId !== snapshotId) await this.db.set(key, { snapshotId, time: board.scanned })
        }
      }
    }
    if (!only) await attachMonitoring(this.db, board)
    return board
  }
  private async timeline(issueId: string, fingerprint: string): Promise<Timeline> {
    const link = (await this.links()).links.find(l => l.issueId === numeric(issueId))
    if (!link) throw new UserError('The link changed. Scan again to see current history.')
    const item = await this.evaluate(link, false, new Map())
    if (!item.fingerprint || item.fingerprint !== fingerprint) throw new UserError(changed)
    const history = await this.db.get<History>(this.prefix + 'scan:' + item.id)
    const events = [...(history?.events ?? [])]
    const posted = await this.db.get<Posted>(await this.personalKey('posted:' + item.id))
    if (posted && await this.products.find(issueId, posted.textHash, this.actor, posted.commentId).catch(() => undefined)) {
      events.push({ time: posted.time, title: 'Correction posted', detail: 'Your latest confirmed Jira comment is visible.' })
    }
    if (!this.panel) {
      const snapshot = await this.db.get<Snapshot>(await this.personalKey('forecast'))
      if (snapshot?.details.anchor === item.key) {
        const board = await this.scan(false)
        if (await sameScope(board, snapshot)) {
          const { saved, current, proposed, predicted, checked } = snapshot.details
          events.push({ time: saved, title: 'Forecast saved',
            detail: `${current} → ${proposed} · ${predicted.length} projected conflicts` })
          const prior = await this.db.get<Verification>(await this.personalKey('verified'))
          if (prior?.snapshotId === await hash(snapshot)) {
            events.push({ time: prior.time, title: 'Forecast verified on rescan',
              detail: `All ${checked} compared issues matched the prediction at that time.` })
          }
        }
      }
    }
    return { events: events.sort((a, b) => b.time.localeCompare(a.time)) }
  }
  async draft(id: string, fingerprint?: string): Promise<Draft> {
    return (await this.prepare(id, fingerprint)).draft
  }
  private async prepare(id: string, fingerprint?: string) {
    const link = (await this.links()).links.find(l => l.issueId === numeric(id))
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
    return { checkId: f.id, draft: { issueId: f.issueId, fingerprint: f.fingerprint, operation, text } }
  }
  private receipt(issue: Issue, operation: string, commentId: string): Receipt {
    return { operation, commentId, url: issue.url + '?focusedCommentId=' + numeric(commentId) }
  }

  // A receipt belongs to an earlier operation. The current rule, fact and link may all have changed.
  private async reconcile(input: Draft): Promise<Receipt> {
    const { issueId, fingerprint, operation, text } = input
    if (typeof fingerprint !== 'string' || !/^[a-f0-9]{64}$/.test(fingerprint) ||
        typeof text !== 'string' || operation !== await hash(['comment', this.prefix, fingerprint])) {
      throw new UserError('Invalid review details. Check Jira activity for the original review ID.')
    }
    const issue = await this.issue(numeric(issueId))
    const key = this.prefix + 'post:' + operation
    const attempt = await this.db.get<Attempt>(key)
    if (!attempt) throw new UserError('No submission was recorded. Review the draft again.')
    if (!attempt.actor || !attempt.textHash || attempt.issueId !== issue.id ||
        attempt.fingerprint !== fingerprint || attempt.textHash !== await hash(text)) {
      // Legacy records cannot establish the exact approved content. Never upgrade from client data.
      throw new UserError('Cannot verify this receipt. Inspect Jira activity for the original review ID.')
    }
    // Even a known ID must still be visible to the caller. Only return receipt metadata.
    const found = await this.products.find(issue.id, attempt.textHash, attempt.actor, attempt.commentId)
    if (!found) return { operation, uncertain: true }
    if (!attempt.commentId) await this.db.set(key, { ...attempt, commentId: found })
    return this.receipt(issue, operation, found)
  }

  private async submit(input: Draft): Promise<Receipt> {
    const { checkId, draft: { issueId, fingerprint, operation, text } } = await this.prepare(input.issueId, input.fingerprint)
    if (input.fingerprint !== fingerprint || input.operation !== operation || input.text !== text) {
      throw new UserError(changed)
    }
    if (!await this.products.permission(issueId, 'ADD_COMMENTS')) {
      throw new UserError('You need Add Comments permission on this Jira issue.')
    }
    const key = this.prefix + 'post:' + operation
    const attempt: Attempt = { actor: this.actor, issueId, fingerprint, textHash: await hash(text) }
    if (!await this.db.claim(key, attempt)) return this.reconcile(input)
    let commentId: string
    try {
      commentId = numeric(await this.products.post(issueId, text))
    } catch (error) {
      if (error instanceof RejectedWrite) {
        await this.db.remove(key)
        throw error
      }
      return { operation, uncertain: true }
    }
    try {
      await this.db.set(key, { ...attempt, commentId })
      // An optional activity marker must never turn a confirmed delivery into a retry.
      const marker = await this.personalKey('posted:' + checkId)
      await this.db.set(marker, { time: new Date().toISOString(), textHash: attempt.textHash, commentId })
        .catch(() => console.warn('Could not store the correction timeline marker'))
      return this.receipt(await this.issue(issueId), operation, commentId)
    } catch {
      return { operation, uncertain: true }
    }
  }
  async run(request: RequestData): Promise<Output> {
    switch (request.op) {
      case 'monitoring': {
        if (this.panel || typeof request.enabled !== 'boolean' || !await this.products.administer?.(this.project.id)) {
          throw new UserError('Only a Jira project administrator can change monitoring from the project dashboard.')
        }
        await configureMonitoring(this.db, this.project.id, request.enabled)
        return this.scan(false)
      }
      case 'scan': return this.scan(true)
      case 'watch': return this.scan(false)
      case 'timeline': return this.timeline(request.issueId, request.fingerprint)
      case 'forecast':
      case 'clearForecast': {
        if (this.panel) throw new UserError('Manage forecasts on the project page.')
        const key = await this.personalKey('forecast')
        const board = await this.scan(false)
        if (request.op === 'clearForecast') {
          await this.db.remove(key)
          await this.db.remove(await this.personalKey('verified'))
        }
        else {
          const snapshot = await makeForecast(board, request)
          await this.db.set(key, snapshot)
          board.forecast = await verifyForecast(board, snapshot)
        }
        return board
      }
      case 'inspect': return this.inspect(request.key, request.page)
      case 'link': {
        const issues = await this.targets(request.key)
        const page = await this.products.page(pageId(request.page, this.products.origin))
        if (!choices(page.doc).includes(request.decisionId)) throw new UserError('Reload the page and select a current decision ID.')
        return this.editLinks(issues, request.linkVersion, { pageId: page.id, decisionId: request.decisionId })
      }
      case 'unlink':
        return this.editLinks([await this.issue(numeric(request.issueId))], request.linkVersion)
      case 'preview': return this.draft(request.issueId, request.fingerprint)
      case 'post': return this.submit(request.draft)
      case 'reconcile': return this.reconcile(request.draft)
      default: throw new UserError('Unknown action.')
    }
  }
}
export class RejectedWrite extends UserError {}
