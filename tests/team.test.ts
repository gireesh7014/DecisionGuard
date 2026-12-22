import assert from 'node:assert/strict'
import test from 'node:test'
import { PDFDocument } from 'pdf-lib'
import { teamFixture } from './teamFixture'
import { LIMIT, LINK_BATCH, READ_CONCURRENCY, type Board, type Receipt } from '../src/model'
import { reportPdf } from '../ui/reportPdf'
import { reportText } from '../src/briefing'
import { projectLimit } from '../src/impact'
import { forecastReference } from '../src/forecast'

test('two authorized batches reach capacity, replacing links at capacity works and overflow never commits', async () => {
  const { alice, bob, populate, issues, entities, storeKey } = teamFixture()
  populate([])
  const link = (keys:string[], linkVersion:number) => ({op:'link' as const, key:keys.join(', '), page:'204', decisionId:'DATA-04', linkVersion})
  const keys = issues.map(i => i.key)
  const first = await alice.run(link(keys.slice(0,LINK_BATCH),3)) as Board
  const full = await bob.run(link(keys.slice(LINK_BATCH,LIMIT),first.linkVersion)) as Board
  assert.equal(full.total,20)
  assert.equal(full.checked,18)
  assert.equal(projectLimit(full,full.items[0],'14','days').checked,18)
  assert.match(reportText(full),/EXP-120/)
  const before = structuredClone(entities)
  await assert.rejects(alice.run(link(['EXP-121'],full.linkVersion)),/20 links/)
  assert.deepEqual(entities,before)
  const next = await bob.run(link(['EXP-120'],full.linkVersion)) as Board
  assert.equal(next.total,LIMIT)
  assert.equal(entities.get(storeKey)?.version,full.linkVersion+1)
  const pdf = await PDFDocument.load(await reportPdf(next))
  assert.ok(pdf.getPageCount() >= 3)
  assert.match(pdf.getTitle()!,/EXP/)
})

test('large project scan preserves order, shares one decision read and bounds parallelism', async () => {
  const { alice, products, populate, links } = teamFixture()
  populate()
  let active = 0, peak = 0, pages = 0
  const {issue, page} = products
  products.issue = async id => {
    peak = Math.max(peak, ++active)
    await new Promise(resolve => setTimeout(resolve, Number(id)%4))
    active--
    return issue(id)
  }
  products.page = async id => { pages++; return page(id) }
  const scan = await alice.scan(false)
  assert.equal(peak,READ_CONCURRENCY)
  assert.equal(pages,1)
  assert.deepEqual(scan.items.map(i => i.issueId),links.map(l => l.issueId))
})

test('denial on the last key aborts the whole batch and no cached rows leak after page access is revoked', async () => {
  const { products, alice, bob, access, entities, issues, comments } = teamFixture()
  products.permission = async id => id !== '110'
  await assert.rejects(alice.run({ op:'link', linkVersion:0, page:'204', decisionId:'DATA-04',
    key:issues.slice(0,10).map(i => i.key).join(',') }),/EXP-110/)
  assert.equal(entities.size,0)
  const scan = await bob.scan(true)
  const draft = await bob.draft('101',scan.items[0].fingerprint)
  access.read = false
  await assert.rejects(bob.run({op:'post',draft}))
  await assert.rejects(bob.run({op:'timeline',issueId:'101',fingerprint:draft.fingerprint}))
  const blocked = await bob.scan(true)
  assert.equal(blocked.unchecked,4)
  assert.doesNotMatch(reportText(blocked),/DATA-04|90 days|https:/)
  assert.equal(comments.length,0)
  assert.equal((await alice.scan(true)).checked,2)
})

test('same correction submitted concurrently by different actors has only one Jira write', async () => {
  const { alice, bob, comments } = teamFixture()
  const [a,b] = await Promise.all([alice.draft('101'),bob.draft('101')])
  assert.equal(a.operation,b.operation)
  const replies = await Promise.all([alice.run({op:'post',draft:a}),bob.run({op:'post',draft:b})]) as Receipt[]
  assert.equal(comments.length,1)
  assert.ok(replies.some(r => r.commentId === '1'))
  assert.ok(replies.every(r => r.uncertain || r.commentId === '1'))
})

test('forecasts remain personal while both reviewers see the same link changes', async () => {
  const {alice,bob} = teamFixture()
  const board = await alice.scan(true)
  await alice.run({op:'forecast',issueId:'101',maximum:'14',unit:'days',
    reference:await forecastReference(board,'101','14','days')})
  assert.equal((await bob.scan(true)).forecast,undefined)
  await bob.run({op:'clearForecast'})
  assert.equal((await alice.scan(true)).forecast?.state,'pending')
  await bob.run({op:'unlink',issueId:'104',linkVersion:board.linkVersion})
  assert.equal((await alice.scan(true)).forecast?.state,'changed')
})
