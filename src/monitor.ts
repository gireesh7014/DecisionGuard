import { compare, hash } from './compare'
import { readProjectLinks } from './links'
import { READ_CONCURRENCY, type Board, type Comparison, type Link, type Page } from './model'
import type { Products, Store } from './service'
import { numeric } from './validation'

export const monitorPrefix = 'dg:monitor:'
const resultKey = (id: string) => 'dg:' + id + ':observations'
type Snapshot = { generation: string; version: number; at: string; seen: Record<string, string> }

// A new opt-in must never reuse observations from a previous opt-in.
export async function configureMonitoring(db: Store, project: string, enabled: boolean) {
  const key = monitorPrefix + numeric(project)
  if (enabled) await db.claim(key, Date.now() + '-' + crypto.randomUUID())
  else {
    await db.remove(key)
    await db.remove(resultKey(project))
  }
}

const digest = (link: Link, result: Comparison) => hash([
  link.issueId, link.pageId, link.decisionId, result.check, result.ruleHash, result.factHash, result.status,
])

// This worker never creates a Guard, records a user scan or receives a comment writer.
export async function observeProject(db: Store, sources: Pick<Products,'issue'|'page'>, project: string,
  now = Date.now(), simulate = false) {
  const key = monitorPrefix + numeric(project)
  const generation = await db.get<string>(key)
  if (!generation) return 'disabled'
  const linksKey = 'dg:' + project + ':links'
  const { links, version } = await readProjectLinks(db, linksKey)
  if (!links.length) return 'empty'
  const last = await db.get<Snapshot>(resultKey(project))
  const previous = last?.generation === generation && last.version === version ? last : undefined
  if (!simulate && previous && now - Date.parse(previous.at) < 45 * 60000) return 'duplicate'
  const at = new Date(now).toISOString()
  const seen: Record<string, string> = {}
  const pages = new Map<string, Promise<Page>>()
  for (let start = 0; start < links.length; start += READ_CONCURRENCY) {
    await Promise.all(links.slice(start, start + READ_CONCURRENCY).map(async link => {
      try {
        const issue = await sources.issue(link.issueId)
        if (issue.id !== link.issueId || issue.project.id !== project) return
        if (!pages.has(link.pageId)) pages.set(link.pageId, sources.page(link.pageId))
        const page = await pages.get(link.pageId)!
        if (page.id !== link.pageId) return
        const result = await compare(issue, page, link.decisionId)
        const signature = await digest(link, result)
        seen[signature] = previous?.seen[signature] ?? at
      } catch {
        // A failed read never carries forward a previous match.
      }
    }))
  }
  if (await db.get(key) !== generation || (await readProjectLinks(db, linksKey)).version !== version) return 'changed'
  const newest = await db.get<Snapshot>(resultKey(project))
  if (newest?.generation === generation && newest.at > at) return 'superseded'
  await db.set(resultKey(project), { generation, version, at, seen } satisfies Snapshot)
  return Object.keys(seen).length === links.length ? 'complete' : 'partial'
}

// The viewer must independently retrieve both sources. Never return app-only counts or digests.
export async function attachMonitoring(db: Store, board: Board) {
  try {
    const generation = await db.get<string>(monitorPrefix + board.project.id)
    board.monitoring = { enabled: !!generation, enabledAt: generation ? Number(generation.split('-')[0]) : undefined }
    if (!generation) return
    const snapshot = await db.get<Snapshot>(resultKey(board.project.id))
    if (snapshot?.generation !== generation || snapshot.version !== board.linkVersion) return
    let matched = 0
    for (const f of board.items) {
      if (f.status === 'unavailable' || !f.pageId || !f.decisionId) continue
      const signature = await digest({issueId:f.issueId, pageId:f.pageId, decisionId:f.decisionId}, f)
      if (!snapshot.seen[signature]) continue
      matched++
      if (f.status === 'conflict') f.monitoredSince = snapshot.seen[signature]
    }
    board.monitoring = { enabled:true, lastRun:snapshot.at, matched }
  } catch {
    board.monitoring = { enabled:false, unavailable:true }
  }
}
