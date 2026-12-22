import { Guard } from '../src/service'
import { observeProject } from '../src/monitor'
import { rows } from '../src/parser'
import { RULE, FACT, sampleFact, sampleRule } from '../src/templates'
import type { Client } from '../src/model'
import { addTestIssues, sandbox, tableDoc } from './fixtures'

function previewData() {
  const data = sandbox()
  if (new URLSearchParams(location.search).get('size') === '20') {
    addTestIssues(data, 20)
    data.entities.set('dg:10001:links', { version: 1, links: data.issues.map(issue =>
      ({ issueId: issue.id, pageId: data.source.id, decisionId: sampleRule[0] })) })
  }
  return data
}
let data = previewData()
function issueFor(key: string) { return data.issues.find(i => i.key === key) ?? data.issues[0] }
export const client: Client = {
  async call(request) {
    await new Promise(resolve => setTimeout(resolve, 180))
    return new Guard(data.products, data.store, 'local-user', data.project).run(request)
  },
  async open() {},
  async rovo() { return false },
  async explainChange() { throw new Error('Rovo needs a live Atlassian site.') },
  async explain() { throw new Error('Rovo needs a live Atlassian site.') },
  demo: {
    async simulateMonitor() {
      await observeProject(data.store, data.products, data.project.id, Date.now(), true)
    },
    lastIssueKey: data.issues.at(-1)!.key,
    comments(key) { return data.comments.filter(c => c.issue === issueFor(key).id).map(c => c.text) },
    value(key) { return rows(issueFor(key).doc, 'jira')[0].cells[3] },
    mutate(change, key) {
      const issue = issueFor(key)
      if (change === 'reset') data = previewData()
      if (change === 'deny') data.flags.blocked = true
      if (change === 'restore') data.flags.blocked = false
      if (change === 'edit') data.source.version++
      if (change === 'rule') {
        const rule = [...sampleRule]
        rule[5] = data.source.version % 2 === 1 ? '14' : '21'
        data.source.doc = JSON.stringify(tableDoc(RULE, [rule], 'Approved decisions'))
        data.source.version++
      }
      if (change.startsWith('fact:')) {
        issue.doc = tableDoc(FACT, [sampleFact(change.slice(5), issue.key === 'EXP-104' ? 'database_backup' : 'customer_export')])
        issue.updated = new Date().toISOString()
      }
    },
  },
}
