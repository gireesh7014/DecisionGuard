import { LIMIT, UserError, type Link } from './model'
import { token } from './parser'
import { numeric } from './validation'

export type ProjectLinks = { version: number; links: Link[] }

export interface LinkStore {
  get<T>(key: string): Promise<T | undefined>
  readProject(key: string): Promise<ProjectLinks | undefined>
  createProject(key: string, initial: ProjectLinks): Promise<void>
  replaceProject(key: string, before: number, next: ProjectLinks): Promise<void>
  linksPaused(): boolean
}

function validate(value: unknown, maximum = LIMIT): Link[] {
  const invalid = new UserError('Invalid stored links. Ask the app owner to inspect this project before editing.')
  if (!Array.isArray(value) || value.length > maximum) throw invalid
  const ids = new Set<string>()
  return Array.from(value, row => {
    if (!row || Array.isArray(row) || typeof row.decisionId !== 'string' || !token.test(row.decisionId) || ids.has(row.issueId)) throw invalid
    ids.add(row.issueId)
    return { issueId: numeric(row.issueId), pageId: numeric(row.pageId), decisionId: row.decisionId }
  })
}

// Version zero is a read-only view of legacy KVS. A scan or Rovo action never starts a migration.
export async function readProjectLinks(db: LinkStore, key: string): Promise<ProjectLinks> {
  const record = await db.readProject(key)
  if (record === undefined) {
    const legacy = await db.get<unknown>(key)
    // Legacy writers never stored more than four. Do not import a corrupt legacy list.
    return { version: 0, links: legacy === undefined ? [] : validate(legacy, 4) }
  }
  if (!record || !Number.isSafeInteger(record.version) || record.version < 1 || record.version > 2147483647) {
    throw new UserError('Invalid project link version. Contact the app owner.')
  }
  return { version: record.version, links: validate(record.links) }
}

export async function editProjectLinks(db: LinkStore, key: string, seen: number, targets: string[],
  source?: Pick<Link, 'pageId' | 'decisionId'>): Promise<string | undefined> {
  if (db.linksPaused()) throw new UserError('Link edits are paused during a storage upgrade. Try again after the upgrade.')
  const current = await readProjectLinks(db, key)
  if (seen !== current.version) return 'Links changed since your scan. Check the refreshed list before trying again.'
  if (current.version === 2147483647) throw new UserError('Link version limit reached. Ask the app owner to review storage.')
  const links = current.links.filter(link => !targets.includes(link.issueId))
  if (source && links.length + targets.length > LIMIT) throw new UserError(`This project supports ${LIMIT} links. Remove ${links.length + targets.length - LIMIT} selections or unlink existing issues.`)
  if (source) links.push(...targets.map(issueId => ({ issueId, ...source })))
  const before = current.version || 1
  const next = { version: before + 1, links: validate(links) }
  try {
    if (!current.version) await db.createProject(key, { version: 1, links: current.links })
    await db.replaceProject(key, before, next)
  } catch {
    // An error may mean a competing writer won, or our own response was lost.
    // The caller must refresh, including after an initialization race. Never replay this list.
    return 'Could not confirm this edit. Check the refreshed links before making another change.'
  }
}
