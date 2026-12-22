import { addTestIssues, sandbox } from '../ui/fixtures'
import { Guard } from '../src/service'
import type { Link } from '../src/model'

export function teamFixture() {
  const data = sandbox()
  const { issues, products, store, project } = data
  addTestIssues(data, 21)
  const storeKey = 'dg:10001:links'
  const links = issues.slice(0,20).map(issue => ({ issueId:issue.id, pageId:'204', decisionId:'DATA-04' }))
  const access = { read:true, edit:true, comment:true }
  const alice = new Guard(products, store, 'alice', project)
  const bob = new Guard({
    ...products,
    async administer() { return false },
    async page(id) {
      if (!access.read) throw new Error('Restricted source')
      return products.page(id)
    },
    async permission(_,action) { return action === 'ADD_COMMENTS' ? access.comment : access.edit },
  }, store, 'bob', project)
  const populate = (group: Link[] = links) => data.entities.set(storeKey, { version: 3, links:group })
  return { ...data, storeKey, links, access, alice, bob, populate }
}
