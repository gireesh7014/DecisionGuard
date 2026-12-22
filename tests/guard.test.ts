import assert from 'node:assert/strict'
import test from 'node:test'
import { parse } from 'yaml'
import { readFileSync } from 'node:fs'
import { compare } from '../src/compare'
import { projectLimit } from '../src/impact'
import { choices, rows } from '../src/parser'
import { Guard, RejectedWrite } from '../src/service'
import { FACT, RULE, sampleFact, sampleRule } from '../src/templates'
import { commentBody, commentText } from '../src/adf'
import { issueKey, pageId } from '../src/validation'
import { UserError, type Receipt, type Board } from '../src/model'
import { sandbox, tableDoc } from '../ui/fixtures'

function setup() {
  const data = sandbox()
  const guard = new Guard(data.products, data.store, 'user', data.project)
  function facts(...items: string[][]) { data.issues[0].doc = tableDoc(FACT, items) }
  function rules(...items: string[][]) { data.source.doc = JSON.stringify(tableDoc(RULE, items, 'Decision register')) }
  const check = () => compare(data.issues[0], data.source, 'DATA-04')
  const first = async () => (await guard.scan(true)).items[0]
  const draft = async () => guard.draft('101', (await first()).fingerprint)
  return { ...data, guard, facts, rules, check, first, draft }
}

test('ADF preserves headings, split text, excerpts and cell boundaries', () => {
  const doc = tableDoc(RULE, [sampleRule], 'Decisions')
  const cell = (doc.content[1] as any).content[1].content[0]
  cell.content[0].content = [{ type: 'text', text: 'DATA', marks: [{ type: 'strong' }] }, { type: 'text', text: '-04' }]
  const parsed = rows(JSON.stringify(doc), 'confluence')[0]
  assert.equal(parsed.heading, 'Decisions')
  assert.equal(parsed.excerpt, sampleRule.join(' | '))
  assert.deepEqual(choices(doc), ['DATA-04'])
  assert.deepEqual(rows(tableDoc(FACT, [sampleFact()], 'Unrelated'), 'jira'), [])
  assert.deepEqual(rows('<p>90 days</p>', 'confluence'), [])
  cell.attrs.colspan = 2
  assert.equal(rows(doc, 'confluence')[0].malformed, true)
})

test('the four fictional records exercise distinct outcomes with honest coverage', async () => {
  const { guard, products } = setup()
  const read = products.page
  let reads = 0
  products.page = id => { reads++; return read(id) }
  const result = await guard.scan(true)
  assert.equal(reads, 1)
  assert.deepEqual(result.items.map(f => f.status), ['conflict', 'pass', 'review', 'unrelated'])
  assert.deepEqual([result.checked, result.unchecked, result.total], [2, 2, 4])
  assert.equal(result.items[0].limitHours, 720)
  assert.match(result.items[0].reason, /60 days/)
  assert.equal(result.items[3].checked, 0)
})

test('inclusive duration boundary, exact decimal conversions, unsupported values', async () => {
  const { facts, rules, check } = setup()
  for (const [value, unit, status] of [
    ['90','days','conflict'], ['30','days','pass'], ['14','days','pass'], ['0','day','pass'],
    ['720','hours','pass'], ['720.001','hours','conflict'], ['20','weeks','review'],
    ['3 or 4','hours','review'], ['-1','days','review'], ['','days','review'], ['1e2','days','review'],
  ]) {
    facts([...sampleFact(value).slice(0, 4), unit])
    assert.equal((await check()).status, status, value + unit)
  }
  rules([...sampleRule.slice(0, 5), '0.1', 'day'])
  facts([...sampleFact('2.4').slice(0, 4), 'hours'])
  assert.equal((await check()).status, 'pass')
})

test('duplicate, missing, conflicting, ambiguous and unapproved data never pass', async () => {
  const { rules, facts, check } = setup()
  facts(sampleFact('14'))
  for (const group of [[], [sampleRule, sampleRule], [sampleRule, [...sampleRule.slice(0, 5), '5', 'days']],
    ...[[1, 'proposed'], [2, 'many subjects'], [3, ''], [4, '>'], [5, ''], [6, 'years']].map(([i, v]) => {
      const row = [...sampleRule]; row[Number(i)] = String(v); return [row]
    })]) {
    rules(...group)
    assert.equal((await check()).status, 'review')
  }
  rules(sampleRule)
  for (const group of [[], [sampleFact(), sampleFact()], [sampleFact('2', 'x or y')], [sampleFact().slice(0, 4)]]) {
    facts(...group)
    assert.equal((await check()).status, 'review')
  }
  facts(['DATA-04', 'customer_export', 'backup_interval', '90', 'days'])
  assert.equal((await check()).status, 'unrelated')
})

test('irrelevant edits keep the same evidence and allow an unchanged preview', async () => {
  const { source, draft, guard, first } = setup()
  const prior = await draft()
  source.version++
  const doc = JSON.parse(source.doc as string)
  doc.content.unshift({ type: 'paragraph', content: [{ type: 'text', text: 'A new unrelated paragraph.' }] })
  source.doc = JSON.stringify(doc)
  const result = await first()
  assert.equal(result.version, 8)
  assert.equal(result.freshness, 'current')
  assert.equal(result.fingerprint, prior.fingerprint)
  assert.ok((await guard.run({ op: 'post', draft: prior }) as Receipt).commentId)
})

test('rule and fact changes invalidate the draft even when the conflict persists', async () => {
  const { guard, rules, draft, first, facts, comments } = setup()
  const original = await draft()
  rules([...sampleRule.slice(0, 5), '10', 'days'])
  await assert.rejects(guard.run({ op: 'post', draft: original }), /Rescan/)
  assert.equal((await first()).freshness, 'changed')
  const next = await draft()
  facts(sampleFact('105'))
  await assert.rejects(guard.run({ op: 'post', draft: next }), /Rescan/)
  assert.equal(comments.length, 0)
})

test('unavailable sources reveal no saved excerpts or restricted metadata, and block writes', async () => {
  const { flags, guard, draft, comments, products } = setup()
  const original = await draft()
  flags.blocked = true
  const denied = await guard.scan(true)
  assert.equal(denied.checked, 0)
  assert.equal(denied.items[0].status, 'unavailable')
  assert.doesNotMatch(JSON.stringify(denied), /DATA-04|customer_export|Customer data retention/)
  await assert.rejects(guard.run({ op: 'post', draft: original }), /Rescan/)
  flags.blocked = false
  products.issue = async () => { throw new UserError('Permission denied') }
  const restricted = await guard.scan(false)
  assert.doesNotMatch(JSON.stringify(restricted.items), /EXP-101|Retain customer exports|DATA-04/)
  assert.equal(comments.length, 0)
})

test('permission checked at confirmation, tampering rejected, ADF links round trip', async () => {
  const { guard, draft, flags, comments } = setup()
  const original = await draft()
  const body = commentBody(original.text)
  assert.equal(commentText(body), original.text)
  assert.equal(JSON.stringify(body).match(/"type":"link"/g)?.length, 2)
  await assert.rejects(guard.run({ op: 'post', draft: { ...original, text: 'Edited' } }), /Rescan/)
  flags.permission = false
  await assert.rejects(guard.run({ op: 'post', draft: original }), /Add Comments/)
  await assert.rejects(guard.run({ op: 'unlink', linkVersion: 0, issueId: '101' }), /Edit Issues/)
  assert.equal(comments.length, 0)
})

test('concurrent confirmations serialize by operation, repeat calls return a receipt', async () => {
  const { guard, draft, comments } = setup()
  const original = await draft()
  const submit = () => guard.run({ op: 'post', draft: original }) as Promise<Receipt>
  await Promise.all([submit(), submit(), submit()])
  assert.equal(comments.length, 1)
  assert.equal((await submit()).commentId, '1')
  assert.equal(comments.length, 1)
})

test('a timeout after creation reconciles the exact comment without posting again', async () => {
  const { flags, guard, comments, draft } = setup()
  const original = await draft()
  flags.timeout = true
  const pending = await guard.run({ op: 'post', draft: original }) as Receipt
  assert.equal(pending.uncertain, true)
  const result = await guard.run({ op: 'reconcile', draft: original }) as Receipt
  assert.equal(result.commentId, '1')
  assert.equal(comments.length, 1)
})

test('unknown delivery never retries blindly, definite rejection permits another attempt', async () => {
  const { products, guard, draft } = setup()
  const original = await draft()
  let calls = 0
  products.post = async () => {
    calls++
    if (calls === 1) throw new RejectedWrite('Rejected')
    throw new Error('Network')
  }
  const submit = () => guard.run({ op: 'post', draft: original }) as Promise<Receipt>
  await assert.rejects(submit(), /Rejected/)
  assert.ok((await submit()).uncertain)
  assert.ok((await submit()).uncertain)
  assert.equal(calls, 2)
})

test('comment, unavailable, ambiguous or unrelated facts cannot resolve a conflict', async () => {
  const { guard, draft, flags, first, facts } = setup()
  await guard.run({ op: 'post', draft: await draft() })
  assert.equal((await first()).resolved, false)
  flags.blocked = true
  assert.equal((await first()).resolved, false)
  flags.blocked = false
  facts(sampleFact(''))
  assert.equal((await first()).priorConflict, true)
  facts(sampleFact('14', 'database_backup'))
  assert.equal((await first()).resolved, false)
  facts(sampleFact('30'))
  assert.equal((await guard.scan(false)).items[0].resolved, false)
  assert.equal((await first()).resolved, true)
  facts(sampleFact('90'))
  assert.equal((await first()).resolved, false)
})

test('project, panel, link selection, bounded coverage and read-only scans', async () => {
  const { guard, products, project, records, store } = setup()
  const panel = new Guard(products, store, 'me', project, '102')
  assert.equal((await panel.scan(false)).total, 1)
  await assert.rejects(panel.inspect('EXP-101', '204'), /current Jira project/)
  assert.equal(records.size, 1)
  assert.deepEqual((await guard.inspect('EXP-101', '204')).ids, ['DATA-04'])
  const link = { op: 'link' as const, linkVersion: 0, key: 'EXP-101', page: '204', decisionId: 'DATA-04' }
  await assert.rejects(guard.run({ ...link, decisionId: 'OTHER' }), /current decision/)
  assert.equal((await guard.run({ op: 'unlink', linkVersion: 0, issueId: '101' }) as Board).total, 3)
  assert.equal((await guard.run({ ...link, linkVersion: 2 }) as Board).total, 4)
  const links = records.get('dg:10001:links') as unknown[]
  links.push(links[0])
  const current = await guard.scan(false)
  assert.equal(current.total, 4)
  assert.equal(current.linkVersion, 3)
})

test('identifiers and same-origin URLs validated before requests', () => {
  const origin = 'https://site.atlassian.net'
  assert.equal(pageId(origin + '/wiki/spaces/ABC/pages/204/Title', origin), '204')
  assert.equal(pageId(origin + '/wiki/pages/viewpage.action?pageId=204', origin), '204')
  assert.throws(() => pageId('https://other.example/wiki/pages/204', origin))
  assert.throws(() => issueKey('EXP-101?fields=summary'))
})

test('approved regions compare exact codes and draft corrections only for real mismatches', async () => {
  const { rules, facts, draft, check } = setup()
  const rule = ['DATA-04', 'approved', 'customer_export', 'storage_region', 'in', 'eu-west-1, eu-north-1', 'region']
  rules(rule)
  const fact = (value: string) => facts(['DATA-04', 'customer_export', 'storage_region', value, 'region'])
  fact('eu-west-10')
  assert.equal((await check()).status, 'conflict')
  assert.match((await draft()).text, /an approved region such as eu-west-1/)
  fact('EU-NORTH-1')
  assert.equal((await check()).status, 'pass')
  fact('eu-west-1 or eu-north-1')
  assert.equal((await check()).status, 'review')
  rule[5] = 'eu-west-1,'
  rules(rule)
  fact('eu-west-1')
  assert.equal((await check()).status, 'review')
})

test('a changed decision creates a clear delta while an edited paragraph does not', async () => {
  const { rules, source, first } = setup()
  await first()
  source.version++
  assert.equal((await first()).change, undefined)
  rules([...sampleRule.slice(0, 5), '14', 'days'])
  assert.match((await first()).change!, /30 days to 14 days/)
})
test('the named Rovo agent references only declared read tools and Custom UI resources', () => {
  const { modules, app, resources } = parse(readFileSync('manifest.yml', 'utf8'))
  assert.deepEqual(app.compatibility, { jira: { required: true }, confluence: { required: false } })
  assert.deepEqual(modules['rovo:agent'][0].actions, modules.action.map((a: {key:string}) => a.key))
  assert.equal(modules.action.length, 4)
  for (const action of modules.action) assert.equal(action.actionVerb, 'GET')
  assert.equal(modules['jira:projectPage'][0].resource, resources[0].key)
})

test('limit projections honor scope, boundaries and hours without mutating records or resolving findings', async () => {
  const { guard, records } = setup()
  const board = await guard.scan(true)
  const original = structuredClone({ board, records })
  const simulate = (value: string, unit = 'days') => projectLimit(board, board.items[0], value, unit)
  assert.deepEqual(simulate('14').newlyAffected, ['EXP-102'])
  assert.equal(simulate('14').after, 2)
  assert.equal(simulate('720', 'hours').after, 1)
  assert.equal(simulate('720', 'hours').excluded, 2)
  assert.deepEqual(simulate('90').wouldMeet, ['EXP-101'])
  assert.throws(() => simulate('-1'))
  assert.throws(() => simulate('14', 'weeks'))
  assert.deepEqual({ board, records }, original)
  board.items[1].pageId = 'another'
  assert.equal(simulate('14').checked, 1)
  assert.deepEqual(simulate('14').newlyAffected, [])
})

test('batch linking validates every issue before changing the project list', async () => {
  const { guard, products, records } = setup()
  records.set('dg:10001:links', [])
  const key = 'exp-101, EXP-102 EXP-101, EXP-103, EXP-104'
  assert.equal((await guard.inspect(key, '204')).issues.length, 4)
  const request = {op: 'link' as const, linkVersion: 0, key, page: '204', decisionId: 'DATA-04'}
  products.permission = async id => id !== '103'
  await assert.rejects(guard.run(request), /EXP-103/)
  assert.equal((await guard.scan(false)).total, 0)
  products.permission = async () => true
  const tooMany = Array.from({length: 11}, (_, i) => 'EXP-' + (101 + i)).join(', ')
  await assert.rejects(guard.run({...request, key: tooMany}), /up to 10/)
  const next = await guard.run(request) as Board
  assert.equal(next.total, 4)
  assert.equal(next.checked, 2)
})

test('source change is announced once and then retained only as the new baseline', async () => {
  const { first, rules } = setup()
  await first()
  rules([...sampleRule.slice(0, 5), '10', 'days'])
  assert.match((await first()).change!, /30 days to 10 days/)
  assert.equal((await first()).change, undefined)
})

test('recover the original visible receipt after correction, rule change or revoked page access without a new post', async () => {
  for (const kind of ['fact', 'rule', 'page']) {
    const { flags, guard, draft, comments, facts, rules, records, products } = setup()
    const original = await draft()
    flags.timeout = true
    const post = () => guard.run({ op: 'post', draft: original }) as Promise<Receipt>
    assert.ok((await post()).uncertain)
    const saved = records.get('dg:10001:post:' + original.operation)
    assert.doesNotMatch(JSON.stringify(saved), /DATA-04|customer_export|30 days/)
    if (kind === 'fact') facts(sampleFact('30'))
    if (kind === 'rule') rules([...sampleRule.slice(0, 5), '14', 'days'])
    if (kind === 'page') flags.blocked = true
    await assert.rejects(post(), /Rescan/)
    const recover = () => guard.run({ op: 'reconcile', draft: original }) as Promise<Receipt>
    products.page = async () => { throw new Error('Should not require a current page') }
    const result = await recover()
    assert.equal(result.commentId, '1')
    assert.match(result.url!, /EXP-101\?focusedCommentId=1/)
    assert.doesNotMatch(JSON.stringify(result), /DATA-04|customer_export|30 days/)
    assert.equal(comments.length, 1)
    products.find = async () => undefined
    assert.deepEqual(await recover(), { operation: original.operation, uncertain: true })
    products.issue = async () => { throw new UserError('Access denied') }
    await assert.rejects(recover(), /Access denied/)
    assert.equal(comments.length, 1)
  }
})

test('receipt recovery rejects spoofed fields, wrong panels and incomplete legacy attempts', async () => {
  const { guard, draft, flags, records, products, project, store, comments } = setup()
  flags.timeout = true
  const original = await draft()
  await guard.run({ op: 'post', draft: original })
  const recover = (change = {}, service = guard) => service.run({ op: 'reconcile', draft: { ...original, ...change } })
  for (const update of [{ text: 'Replace' }, { operation: 'x' }, { issueId: '102' }, { fingerprint: 'y' }]) {
    await assert.rejects(recover(update), /review ID/)
  }
  await assert.rejects(recover({}, new Guard(products, store, 'user', project, '102')), /current Jira project/)
  const key = 'dg:10001:post:' + original.operation
  records.set(key, { actor: 'user', commentId: '1' })
  await assert.rejects(recover(), /review ID/)
  assert.equal(comments.length, 1)
})

test('isolate only reliably identified unrelated malformed data in both sources', async () => {
  for (const kind of ['jira', 'confluence']) {
    const { facts, rules, first, draft, guard } = setup()
    const set = kind === 'jira' ? facts : rules
    const selected = kind === 'jira' ? sampleFact() : sampleRule
    const before = await draft()
    set(selected, ['OTHER-99', ...selected.slice(1, -1)])
    const after = await first()
    assert.equal(after.status, 'conflict')
    assert.equal(after.fingerprint, before.fingerprint)
    assert.equal((await guard.draft('101', before.fingerprint)).operation, before.operation)
    for (const id of ['', 'DATA-04', 'invalid id']) {
      set(selected, [id, ...selected.slice(1, -1)])
      assert.equal((await first()).status, 'review')
    }
    set(selected, selected)
    assert.equal((await first()).status, 'review')
  }
})

test('unreliable IDs from merged cells or damaged headers cannot be filtered away', async () => {
  const { issues, check } = setup()
  for (const part of ['header','merged','span']) {
    const doc = tableDoc(FACT, [sampleFact('30'), ['OTHER-99', ...sampleFact().slice(1)]])
    const table = (doc.content[1] as any).content
    if (part === 'header') table[0].content.reverse()
    else table[2].content[0].attrs[part === 'merged' ? 'colspan' : 'rowspan'] = 2
    issues[0].doc = doc
    assert.equal((await check()).status, 'review')
  }
})

test('publishing the proposed 14-day maximum produces the two predicted conflicts and one verified correction', async () => {
  const { guard, rules, facts, source, comments } = setup()
  const start = await guard.scan(true)
  const projection = projectLimit(start, start.items[0], '14', 'days')
  assert.deepEqual(projection.newlyAffected, ['EXP-102'])
  const stale = await guard.draft('101', start.items[0].fingerprint)
  rules([...sampleRule.slice(0, 5), '14', 'days'])
  source.version++
  await assert.rejects(guard.run({ op: 'post', draft: stale }), /Rescan/)
  assert.equal(comments.length, 0)
  const current = await guard.scan(true)
  assert.deepEqual(current.items.filter(i => i.status === 'conflict').map(i => i.key),
    [...projection.continuing, ...projection.newlyAffected])
  const fresh = await guard.draft('101', current.items[0].fingerprint)
  const receipt = await guard.run({ op: 'post', draft: fresh }) as Receipt
  assert.match(receipt.url!, /EXP-101\?focusedCommentId=1/)
  assert.equal(comments.length, 1)
  facts(sampleFact('14'))
  const corrected = await guard.scan(true)
  assert.deepEqual(corrected.items.map(i => i.resolved), [true, false, false, false])
  assert.deepEqual(corrected.items.map(i => i.status), ['pass','conflict','review','unrelated'])
})
