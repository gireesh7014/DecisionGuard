import { Guard } from '../src/service'
import { rows } from '../src/parser'
import { RULE, FACT, sampleFact, sampleRule } from '../src/templates'
import type { Client } from '../src/model'
import { sandbox, tableDoc } from './fixtures'

let data = sandbox()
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
    comments(key) { return data.comments.filter(c => c.issue === issueFor(key).id).map(c => c.text) },
    value(key) { return rows(issueFor(key).doc, 'jira')[0].cells[3] },
    mutate(change, key) {
      const issue = issueFor(key)
      if (change === 'reset') data = sandbox()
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
