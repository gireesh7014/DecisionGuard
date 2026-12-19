import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import api, { type Route } from '@forge/api'
import { handler, evidence, assess, preview, impact } from '../src/index'
import { storage } from '../src/forge'
import { sandbox } from '../ui/fixtures'
import type { Board, Draft, Receipt, RequestData } from '../src/model'

test('resolver and all four Rovo handlers use real Forge routes with simulated product responses', async t => {
  const { project, issues, source, store, records } = sandbox()
  const origin = 'https://demo.atlassian.net'
  let posted = 0
  let denied = false
  const paths: string[] = []
  const jira = async (path: Route, init?: { method?: string; body?: string }) => {
    paths.push(path.value)
    const url = new URL(path.value, origin)
    if (url.pathname.endsWith('/serverInfo')) return Response.json({ baseUrl: origin })
    if (url.pathname.endsWith('/project/10001')) return Response.json(project)
    if (url.pathname.endsWith('/mypermissions')) {
      assert.equal(url.searchParams.get('issueId'), '101')
      assert.equal(url.searchParams.get('permissions'), 'ADD_COMMENTS')
      return Response.json({ permissions: { ADD_COMMENTS: { havePermission: true } } })
    }
    if (url.pathname.endsWith('/issue/101/comment') && init?.method === 'POST') {
      const adf = JSON.parse(init.body!).body
      assert.equal(adf.type, 'doc')
      assert.match(JSON.stringify(adf), /Review ID/)
      posted++
      return Response.json({ id: '553' }, { status: 201 })
    }
    const issue = issues.find(i => url.pathname.endsWith('/issue/' + i.id) || url.pathname.endsWith('/issue/' + i.key))
    if (!issue) throw Error('Unexpected Jira path')
    assert.match(url.searchParams.get('fields')!, /description/)
    return Response.json({
      id: issue.id, key: issue.key,
      fields: { summary: issue.title, description: issue.doc, updated: issue.updated, project },
    })
  }
  const confluence = async (path: Route) => {
    assert.equal(path.value, '/wiki/api/v2/pages/204?body-format=atlas_doc_format')
    if (denied) return new Response(null, { status: 403 })
    return Response.json({
      id: source.id, title: source.title, status: 'current', version: { number: source.version },
      body: { atlas_doc_format: { value: source.doc } },
    })
  }
  t.mock.method(api, 'asUser', () => ({ requestJira: jira, requestConfluence: confluence }))
  t.mock.method(api, 'asApp', () => { throw Error('Unexpected identity escalation') })
  for (const method of ['get', 'set', 'claim', 'remove'] as const) t.mock.method(storage, method, store[method])
  const context = { accountId: 'test-user', extension: { project: { id: project.id } } }
  const input = { issueKey: 'EXP-101' }
  const missing = await evidence(input, {})
  assert.match(missing.error!, /signed-in/)
  assert.equal(paths.length, 0)
  const single = await evidence(input, context)
  assert.equal(single.findings?.[0].outcome, 'Conflict found', single.error)
  assert.equal(single.findings![0].issueUrl, origin + '/browse/EXP-101')
  assert.match(single.findings![0].pageUrl!, /pageId=204/)
  const report = await assess(input, context)
  assert.equal(report.totalLinked, 4)
  assert.equal(report.checked, 2)
  const plan = await preview(input, context)
  assert.match(plan.draft!, /90 days/)
  const whatIf = await impact({ ...input, maximum: '14', unit: 'days' }, {principal: { accountId: context.accountId }})
  assert.deepEqual(whatIf.projection?.newlyAffected, ['EXP-102'])
  assert.equal(whatIf.projection?.excluded, 2)
  assert.deepEqual(whatIf.findings, [])
  assert.equal(records.size, 1)
  assert.equal(posted, 0)
  const spoofed = await handler({ call: { functionKey: 'decisionGuard', payload: { op: 'scan' } }, context })
  assert.match((spoofed as { error: string }).error, /Sign in/)
  const invoke = async <T>(payload: RequestData) => {
    const response = await handler({ call: { functionKey: 'decisionGuard', payload }, context },
      { principal: { accountId: context.accountId } }) as { result: T; error?: string }
    assert.equal(response.error, undefined)
    return response.result
  }
  const board = await invoke<Board>({ op: 'scan' })
  assert.equal(board.items[0].version, 7)
  const draft = await invoke<Draft>({ op: 'preview', issueId: '101', fingerprint: board.items[0].fingerprint })
  assert.equal(draft.text, plan.draft)
  const result = await invoke<Receipt>({ op: 'post', draft })
  assert.equal(result.url, origin + '/browse/EXP-101?focusedCommentId=553')
  assert.equal(posted, 1)
  denied = true
  const revoked = await evidence(input, context)
  assert.equal(revoked.findings![0].outcome, 'Source unavailable')
  assert.equal(revoked.findings![0].rule, undefined)
})
