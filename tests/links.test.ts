import assert from 'node:assert/strict'
import test from 'node:test'
import { kvs } from '@forge/kvs'
import { storage } from '../src/forge'
import { Guard } from '../src/service'
import type { Board, Link } from '../src/model'
import { sandbox } from '../ui/fixtures'

const key = 'dg:10001:links'
function setup() {
  const data = sandbox()
  const guard = new Guard(data.products, data.store, 'alice', data.project)
  const remove = (issueId: string, linkVersion: number) =>
    guard.run({ op: 'unlink', issueId, linkVersion }) as Promise<Board>
  return { ...data, remove, guard }
}

test('read-only scans never migrate, pause blocks edits, legacy backup survives the last unlink', async () => {
  const { guard, remove, records, entities, store } = setup()
  const original = structuredClone(records.get(key))
  assert.equal((await guard.scan(false)).linkVersion, 0)
  store.linksPaused = () => true
  await assert.rejects(remove('101', 0), /paused/)
  assert.equal(entities.size, 0)
  store.linksPaused = () => false
  let board = await remove('101', 0)
  assert.equal(board.linkVersion, 2)
  for (const id of ['102','103','104']) board = await remove(id, board.linkVersion)
  assert.deepEqual(entities.get(key), { version: 5, links: [] })
  assert.deepEqual(records.get(key), original)
  assert.equal((await guard.scan(false)).total, 0)
  assert.equal(records.has('dg:10001:updating'), false)
})

test('invalid and over-cap legacy values, invalid entities and failed reads never become an empty project', async () => {
  const { remove, records, entities, store, guard } = setup()
  const links = records.get(key) as Link[]
  for (const broken of [null, {}, [null], [links[0], links[0]], [...links, { ...links[0], issueId: '105' }],
      [{ ...links[0], issueId: 'x' }], [{ ...links[0], decisionId: 'BAD ID' }]]) {
    records.set(key, broken)
    await assert.rejects(remove('101', 0))
    assert.equal(entities.size, 0)
  }
  records.set(key, links)
  entities.set(key, { version: 0, links: [] })
  await assert.rejects(guard.scan(false), /version/)
  entities.set(key, { version: 2147483647, links })
  await assert.rejects(remove('101', 2147483647), /version limit/)
  store.readProject = async () => { throw new Error('Storage unavailable') }
  await assert.rejects(guard.scan(false), /Storage unavailable/)
  store.readProject = async () => undefined
  store.get = async () => { throw new Error('Legacy read failed') }
  await assert.rejects(remove('101', 0), /Legacy read failed/)
})

test('concurrent initialization and concurrent edits each have one winner, stale boards never replay a list', async () => {
  for (const version of [0, 7]) {
    const { remove, entities, records, guard, store, products, project } = setup()
    const bob = new Guard(products, store, 'bob', project)
    if (version) entities.set(key, { version, links: records.get(key) as Link[] })
    const read = store.readProject
    let unblock!: () => void
    const ready = new Promise<void>(resolve => { unblock = resolve })
    let pending = 0
    store.readProject = async name => {
      const snapshot = await read(name)
      if (++pending === 2) unblock()
      await ready
      return snapshot
    }
    const results = await Promise.all([remove('101', version),
      bob.run({ op: 'unlink', issueId: '102', linkVersion: version }) as Promise<Board>])
    assert.equal(results.filter(b => b.linkNotice).length, 1)
    const current = await guard.scan(false)
    assert.equal(current.linkVersion, version ? 8 : 2)
    assert.equal(current.total, 3)
    const old = await remove('103', version)
    assert.match(old.linkNotice!, /changed/)
    assert.equal(old.total, 3)
    const remaining = current.items.find(i => ['101','102'].includes(i.issueId))!
    const next = await remove(remaining.issueId, current.linkVersion)
    assert.deepEqual(next.items.map(i => i.issueId), ['103','104'])
  }
})

test('a restricted teammate cannot read cached evidence or overwrite a concurrent edit', async () => {
  const { guard, products, store, project, entities, remove, records } = setup()
  const board = await guard.scan(true)
  const restricted = new Guard({ ...products,
    async page() { throw new Error('Access denied') },
    async permission() { return false },
  }, store, 'bob', project)
  const before = structuredClone(records)
  const [visible, updated] = await Promise.all([restricted.scan(false), remove('101', board.linkVersion)])
  assert.equal(visible.checked, 0)
  assert.doesNotMatch(JSON.stringify(visible), /DATA-04|customer_export|Customer data retention|pageId=204/)
  assert.equal(updated.total, 3)
  const committed = structuredClone(entities)
  await assert.rejects(restricted.run({ op: 'unlink', issueId: '102', linkVersion: updated.linkVersion }), /Edit Issues/)
  assert.deepEqual(entities, committed)
  assert.deepEqual(records.get(key), before.get(key))
})

test('lost transaction responses trigger a fresh read without automatic retry', async () => {
  const { store, remove, entities } = setup()
  let sends = 0
  const write = store.replaceProject
  store.replaceProject = async (...args) => {
    sends++
    await write(...args)
    throw new Error('Lost reply')
  }
  const recovered = await remove('101', 0)
  assert.equal(recovered.linkVersion, 2)
  assert.equal(recovered.total, 3)
  assert.match(recovered.linkNotice!, /confirm/)
  assert.equal(sends, 1)
  assert.equal(entities.get(key)!.links.some(link => link.issueId === '101'), false)
  store.replaceProject = async () => {
    store.readProject = async () => { throw new Error('Refresh failed') }
    throw new Error('Unknown')
  }
  await assert.rejects(remove('102', 2), /Refresh failed/)
})

test('the installed Forge SDK serializes a create-only entity followed by a version-conditional set', async t => {
  // Exercise the real SDK builders. Replace only the transport, never access a live tenant.
  const transport = (kvs as unknown as { storageApi: {
    setEntity: (input: unknown) => Promise<void>
    transact: (input: unknown) => Promise<void>
  } }).storageApi
  const create = t.mock.method(transport, 'setEntity', async () => {})
  const transact = t.mock.method(transport, 'transact', async () => {})
  const initial = { version: 1, links: [] }
  const next = { version: 2, links: [{ issueId: '101', pageId: '204', decisionId: 'DATA-04' }] }
  await storage.createProject(key, initial)
  await storage.replaceProject(key, 1, next)
  assert.deepEqual(create.mock.calls[0].arguments[0], {
    key, entityName: 'project-links', value: initial, options: { keyPolicy: 'FAIL_IF_EXISTS' },
  })
  assert.deepEqual(JSON.parse(JSON.stringify(transact.mock.calls[0].arguments[0])), {
    set: [{ key, entityName: 'project-links', value: next,
      conditions: { and: [{ property: 'version', condition: 'EQUAL_TO', values: [1] }] } }],
  })
})

test('a missing legacy list can initialize, but a failed conditional creation never writes a replacement', async () => {
  const { guard, store, entities, records } = setup()
  records.delete(key)
  const link = { op: 'link' as const, linkVersion: 0, page: '204', key: 'EXP-101', decisionId: 'DATA-04' }
  const create = store.createProject
  store.createProject = async () => { throw new Error('Create timed out') }
  const uncertain = await guard.run(link) as Board
  assert.ok(uncertain.linkNotice)
  assert.equal(entities.size, 0)
  store.createProject = create
  assert.equal((await guard.run(link) as Board).linkVersion, 2)
  assert.equal(entities.get(key)!.links.length, 1)
  assert.equal(records.has(key), false)
})
