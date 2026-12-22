import type { ProjectLinks } from '../src/links'
import { hash } from '../src/compare'
import { RULE, FACT, sampleRule, sampleFact } from '../src/templates'
import { UserError, type Issue, type Link, type Page } from '../src/model'
import type { Products, Store } from '../src/service'

import { tableDoc } from './tableDoc'
export { tableDoc }

export function sandbox() {
  const project = { id: '10001', key: 'EXP', name: 'Export Platform' }
  const origin = 'https://fictional.example'
  const source: Page = {
    id: '204', title: 'Customer data retention', version: 7,
    doc: JSON.stringify(tableDoc(RULE, [sampleRule], 'Approved decisions')),
    url: origin + '/wiki/pages/viewpage.action?pageId=204',
  }
  const issues: Issue[] = [
    ['Retain customer exports', '90'],
    ['Expire export downloads', '30'],
    ['Clean up temporary exports', ''],
    ['Archive database backups', '90'],
  ].map(([title, value], i) => ({
    id: String(101 + i), key: 'EXP-' + (101 + i), project, title, updated: new Date().toISOString(),
    doc: tableDoc(FACT, [sampleFact(value, i === 3 ? 'database_backup' : 'customer_export')]),
    url: origin + '/browse/EXP-' + (101 + i),
  }))
  const links: Link[] = issues.map(i => ({ issueId: i.id, decisionId: 'DATA-04', pageId: source.id }))
  const records = new Map<string, unknown>([['dg:10001:links', links]])
  const entities = new Map<string, ProjectLinks>()
  const store: Store = {
    linksPaused: () => false,
    async readProject(key) { return structuredClone(entities.get(key)) },
    async createProject(key, initial) {
      if (entities.has(key)) throw new Error('Already initialized')
      entities.set(key, structuredClone(initial))
    },
    async replaceProject(key, before, next) {
      if (entities.get(key)?.version !== before) throw new Error('Version conflict')
      entities.set(key, structuredClone(next))
    },
    async get<T>(key: string) { return structuredClone(records.get(key)) as T | undefined },
    async set(key, value) { records.set(key, structuredClone(value)) },
    async claim(key, value) {
      if (records.has(key)) return false
      records.set(key, structuredClone(value))
      return true
    },
    async remove(key) { records.delete(key) },
  }
  const comments: { id: string; issue: string; text: string }[] = []
  const flags = { blocked: false, permission: true, timeout: false }
  const products: Products = {
    origin,
    async issue(id) {
      const issue = issues.find(i => i.id === id || i.key === id)
      if (!issue) throw new UserError('Choose a fictional issue from EXP-101 to ' + issues.at(-1)!.key + '.')
      return issue
    },
    async page(id) {
      if (flags.blocked || source.id !== id) throw new UserError('Confluence unavailable. Restore page access and retry.')
      return source
    },
    async permission() { return flags.permission },
    async administer() { return flags.permission },
    async post(issue, text) {
      const id = String(comments.length + 1)
      comments.push({ id, issue, text })
      if (flags.timeout) throw new Error('Network timeout')
      return id
    },
    async find(issue, textHash, _actor, id) {
      for (const comment of comments) {
        if (comment.issue === issue && (!id || comment.id === id) && await hash(comment.text) === textHash) return comment.id
      }
    },
  }
  return { products, store, project, issues, source, flags, comments, records, entities }
}

export function addTestIssues(data: ReturnType<typeof sandbox>, count: number) {
  const { issues, products } = data
  for (let i = issues.length + 101; i <= 100 + count; i++) {
    const base = issues[i % 2]
    issues.push({ ...base, id: String(i), key: 'EXP-' + i, title: 'Export review ' + i,
      url: products.origin + '/browse/EXP-' + i })
  }
}
