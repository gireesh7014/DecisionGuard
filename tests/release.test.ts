import assert from 'node:assert/strict'
import test from 'node:test'
import { Guard } from '../src/service'
import { briefing, changeNotice, reportText } from '../src/briefing'
import { sampleRule, RULE, FACT, sampleFact } from '../src/templates'
import { sandbox, tableDoc } from '../ui/fixtures'
import { trialCase } from '../ui/trialCases'
import { projectLimit } from '../src/impact'
import type { Board } from '../src/model'

async function setup() {
  const data = sandbox()
  const guard = new Guard(data.products, data.store, 'reader', data.project)
  const board = await guard.scan(true)
  return { ...data, guard, board }
}

test('release review separates verified findings from coverage gaps and excludes unreachable evidence', async () => {
  const { guard, board, flags } = await setup()
  const report = briefing(board)
  assert.equal(report.coverage, 50)
  assert.equal(report.conflicts, 1)
  assert.equal(report.rows[0].evidence, '90 days vs maximum 30 days')
  assert.deepEqual(report.rows.map(r => r.key), ['EXP-101','EXP-103','EXP-104','EXP-102'])
  assert.match(reportText(board), /at most 30 days/)
  flags.blocked = true
  const hidden = await guard.scan(true)
  assert.equal(briefing(hidden).disposition, 'Review required')
  assert.doesNotMatch(reportText(hidden), /DATA-04|https:|EXP-101|90 days/)
  assert.match(changeNotice(board, hidden), /availability/)
  assert.equal(briefing({ ...board, total: 0, items: [], checked: 0, unchecked: 0 }).coverage, undefined)
})

test('automatic probe separates version-only edits from rule changes and never writes history', async () => {
  const { board, guard, source, store } = await setup()
  const watch = async () => await guard.run({op:'watch'}) as Board
  store.set = async () => { throw new Error('unexpected write') }
  assert.equal(changeNotice(board, await watch()), '')
  source.version++
  assert.match(changeNotice(board, await watch()), /unchanged/)
  const rule = [...sampleRule]
  rule[5] = '14'
  source.doc = tableDoc(RULE, [rule], 'Approved decisions')
  const updated = await watch()
  assert.match(changeNotice(board, updated), /EXP-102/)
  assert.equal(briefing(updated).conflicts, 2)
  assert.match(changeNotice(updated, { ...updated, linkVersion: updated.linkVersion+1 }), /Linked/)
})

test('a corrected plan is counted once, without claiming a clean release', async () => {
  const { guard, issues } = await setup()
  issues[0].doc = tableDoc(FACT, [sampleFact('14')])
  const summary = briefing(await guard.scan(true))
  assert.equal(summary.resolved, 1)
  assert.equal(summary.conflicts, 0)
  assert.equal(summary.disposition, 'Review required')
})

test('both timed rounds have one answer per question from the comparison engine', async () => {
  for (const [i, answers] of [[0,2,2],[3,1,1]].entries()) {
    for (const [step, expected] of answers.entries()) {
      const { rows } = await trialCase(i, step)
      assert.equal(rows.filter(r => r.answer).length, 1)
      assert.ok(rows[expected].answer)
    }
  }
})

test('30 policy changes predict the exact issue sets, with two incomplete or unrelated rows excluded in each scan', async () => {
  const { issues, guard, source } = await setup()
  const publish = (days: number) => {
    source.version++
    source.doc = tableDoc(RULE, [[...sampleRule.slice(0,5), String(days), 'days']], 'Approved decisions')
  }
  for (let days = 1; days <= 30; days++) {
    publish(31)
    // One hour on either side of the new limit, rotating which ticket is at risk.
    const excess = days % 2
    for (let i = 0; i < 2; i++) {
      const fact = sampleFact(String(24 * days + (i === excess ? 1 : -1)))
      fact[4] = 'hours'
      issues[i].doc = tableDoc(FACT, [fact])
    }
    const current = await guard.scan(false)
    const preview = projectLimit(current, current.items[0], String(days), 'days')
    assert.equal(preview.excluded, 2)
    assert.deepEqual(preview.newlyAffected, [issues[excess].key])
    publish(days)
    const actual = await guard.scan(false)
    assert.equal(actual.unchecked, 2)
    assert.deepEqual(actual.items.filter(i => i.status === 'conflict').map(i => i.key), preview.newlyAffected)
  }
})
