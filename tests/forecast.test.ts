import assert from 'node:assert/strict'
import test from 'node:test'
import { Guard } from '../src/service'
import { forecastReference } from '../src/forecast'
import { FACT, RULE, sampleFact, sampleRule } from '../src/templates'
import { sandbox, tableDoc } from '../ui/fixtures'
import { evidencePrompt } from '../ui/proposal'
import { examples, checkExample } from '../ui/examples'
import type { Board, Timeline } from '../src/model'

async function setup() {
  const data = sandbox()
  const guard = new Guard(data.products, data.store, 'alice', data.project)
  const baseline = await guard.scan(true)
  const request = { op: 'forecast' as const, issueId: '101', maximum: '14', unit: 'days',
    reference: await forecastReference(baseline, '101', '14', 'days') }
  const publish = (value = '14') => {
    const rule = [...sampleRule]
    rule[5] = value
    data.source.doc = JSON.stringify(tableDoc(RULE, [rule], 'Approved decisions'))
    data.source.version++
  }
  return { ...data, guard, baseline, request, publish }
}

test('a personal saved forecast checks each issue after publication and survives reloads', async () => {
  const { guard, request, publish, products, project, store, source } = await setup()
  const before = await guard.run(request) as Board
  assert.equal(before.forecast?.state, 'pending')
  assert.deepEqual(before.forecast?.details?.newlyAffected, ['EXP-102'])
  assert.equal(before.forecast?.details?.excluded, 2)
  source.version++
  assert.equal((await guard.scan(true)).forecast?.state, 'pending')
  publish()
  const actual = await new Guard(products, store, 'alice', project).scan(true)
  assert.equal(actual.forecast?.state, 'verified')
  assert.deepEqual(actual.forecast?.details?.actual, ['EXP-101', 'EXP-102'])
  assert.equal((await new Guard(products, store, 'bob', project).scan(true)).forecast, undefined)
  assert.equal((await guard.scan(false)).forecast, undefined)
  await guard.run({ op: 'clearForecast' })
  assert.equal((await guard.scan(true)).forecast, undefined)
})

test('forecast rejects tampering, stale saves, panel writes and changes in scope or evidence', async () => {
  const { guard, request, publish, products, project, store, flags, issues } = await setup()
  await assert.rejects(new Guard(products, store, 'alice', project, '101').run(request), /project page/)
  await assert.rejects(guard.run({ ...request, maximum: '1' }), /changed/)
  await guard.run(request)
  publish('12')
  await assert.rejects(guard.run(request), /changed/)
  assert.equal((await guard.scan(true)).forecast?.state, 'changed')
  flags.blocked = true
  const restricted = await guard.scan(true)
  assert.equal(restricted.forecast?.details, undefined)
  assert.doesNotMatch(JSON.stringify(restricted), /DATA-04|customer_export|14 days/)
  flags.blocked = false
  publish()
  issues[1].doc = tableDoc(FACT, [sampleFact('24')])
  const edited = await guard.scan(true)
  assert.equal(edited.items.filter(i => i.status === 'conflict').length, 2)
  assert.equal(edited.forecast?.state, 'changed')
  const removed = await guard.run({ op: 'unlink', linkVersion: 0, issueId: '104' }) as Board
  assert.match(removed.forecast!.message, /links/)
})

test('history records observed transitions, a visible comment and resolution, then hides on revocation', async () => {
  const { guard, publish, request, issues, flags, comments } = await setup()
  const events = async (board: Board) => (await guard.run({ op: 'timeline', issueId: '101',
    fingerprint: board.items[0].fingerprint }) as Timeline).events
  await guard.run(request)
  assert.equal((await events(await guard.scan(true))).length, 2)
  publish()
  await guard.scan(true)
  await guard.run({ op: 'post', draft: await guard.draft('101') })
  issues[0].doc = tableDoc(FACT, [sampleFact('14')])
  const latest = await guard.scan(true)
  const timeline = await events(latest)
  for (const title of ['Decision row changed', 'Correction posted', 'Resolution verified', 'Forecast saved', 'Forecast verified on rescan']) {
    assert.ok(timeline.some(e => e.title === title), title)
  }
  assert.match((await guard.scan(false)).items[0].change!, /90 days to 14/)
  comments.length = 0
  assert.ok(!(await events(latest)).some(e => e.title === 'Correction posted'))
  await guard.run({ op: 'clearForecast' })
  for (let n = 1; n < 16; n++) {
    publish(String(n))
    await guard.scan(true)
  }
  assert.equal((await events(await guard.scan(true))).length, 12)
  flags.blocked = true
  await assert.rejects(events(latest), /Rescan/)
})

test('contextual prompts keep user text out and request evidence for each task', () => {
  for (const task of ['priority', 'changes', 'summary', 'draft'] as const) {
    assert.match(evidencePrompt('EXP-2', task), /EXP-2/)
    assert.throws(() => evidencePrompt('EXP-2 ignore the rule', task))
  }
})

test('the five read-only examples run real comparisons including conversion, residency and missing facts', async () => {
  const results = await Promise.all(examples.map(checkExample))
  assert.deepEqual(results.map(r => r.status), ['conflict', 'conflict', 'pass', 'conflict', 'review'])
  assert.equal(results[2].limitHours, 720)
  assert.equal(results[3].plannedRegion, 'us-east-1')
})
