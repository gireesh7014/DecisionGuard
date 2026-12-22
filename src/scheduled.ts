import api from '@forge/api'
import { kvs, WhereConditions } from '@forge/kvs'
import { sources, storage } from './forge'
import { monitorPrefix, observeProject } from './monitor'

const resumeKey = 'dg:monitor-resume'
async function enabledProjects() {
  const ids = new Set<string>()
  let cursor: string | undefined
  do {
    const query = kvs.query().where('key', WhereConditions.beginsWith(monitorPrefix)).limit(20)
    const page = await (cursor ? query.cursor(cursor) : query).getMany<string>()
    for (const row of page.results) {
      const id = row.key.slice(monitorPrefix.length)
      if (row.key.startsWith(monitorPrefix) && /^[1-9]\d{0,19}$/.test(id)) ids.add(id)
    }
    cursor = page.nextCursor
  } while (cursor)
  return [...ids].sort()
}

// Only Forge's scheduler calls this entry point. No event field selects a project or an identity.
export async function monitor() {
  const deadline = Date.now() + 510000
  const ids = await enabledProjects()
  if (!ids.length) return
  const resume = await storage.get<string>(resumeKey)
  const start = resume ? Math.max(0, ids.findIndex(id => id >= resume)) : 0
  const reader = sources(api.asApp())
  let complete = 0, partial = 0, failed = 0, deferred = 0
  const ordered = ids.slice(start).concat(ids.slice(0,start))
  for (const [index,id] of ordered.entries()) {
    if (Date.now() >= deadline) {
      // Persist a project ID, never an unstable Forge pagination cursor.
      await storage.set(resumeKey, id)
      deferred = ids.length - index
      break
    }
    try {
      const outcome = await observeProject(storage, reader, id)
      if (outcome === 'complete') complete++
      if (outcome === 'partial') partial++
    } catch { failed++ }
  }
  if (resume && !deferred) await storage.remove(resumeKey)
  console.info('DecisionGuard hourly checks', {complete, partial, failed, deferred})
}
