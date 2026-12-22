import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { kvs } from '@forge/kvs'
import api, { type Route } from '@forge/api'
import { Guard } from '../src/service'
import { atlassian, storage } from '../src/forge'
import { monitor } from '../src/scheduled'
import { configureMonitoring, monitorPrefix, observeProject } from '../src/monitor'
import { teamFixture } from './teamFixture'
import { tableDoc } from '../ui/fixtures'
import { FACT, sampleFact } from '../src/templates'

const hour = 3600000
const start = Date.now() - 3 * hour
const key = monitorPrefix + '10001'

test('hourly checks are opt-in and require the project administrator on the project page', async () => {
  const { store, alice, bob, products, project, records } = teamFixture()
  const enable = {op:'monitoring',enabled:true} as const
  assert.equal(await observeProject(store,products,project.id), 'disabled')
  await assert.rejects(bob.run(enable),/administrator/)
  await assert.rejects(new Guard(products,store,'alice',project,'101').run(enable), /administrator/)
  await assert.rejects(alice.run({...enable,enabled:'true' as unknown as boolean}), /administrator/)
  assert.equal(records.has(key),false)
  await alice.run(enable)
  const token = records.get(key)
  await alice.run(enable)
  assert.ok(token)
  assert.equal(records.get(key),token)
  await assert.rejects(bob.run({...enable,enabled:false}),/administrator/)
  await observeProject(store,products,project.id)
  await alice.run({...enable,enabled:false})
  assert.equal(records.size,1)
  assert.equal(await observeProject(store,products,project.id),'disabled')
})

test('closed project checks use compact observations, exclude restricted evidence and suppress duplicates', async () => {
  const { store, project, products, records, access, alice, bob, comments, populate, issues } = teamFixture()
  populate()
  await configureMonitoring(store,project.id,true)
  let pages = 0
  const reader = {...products, async page(id:string){ pages++; return products.page(id) }}
  assert.equal(await observeProject(store,reader,project.id,start),'complete')
  assert.equal(await observeProject(store,reader,project.id,start+1000),'duplicate')
  assert.equal(pages,1)
  assert.equal(records.size,3)
  assert.doesNotMatch(JSON.stringify(records.get('dg:10001:observations')), /DATA-04|EXP-|retention|customer|days|conflict|https:/)
  const result = await alice.scan(false)
  assert.equal(result.monitoring?.matched,20)
  assert.equal(result.items[0].monitoredSince,new Date(start).toISOString())
  assert.equal(result.items[1].monitoredSince,undefined)
  access.read = false
  const restricted = await bob.scan(false)
  assert.equal(restricted.monitoring?.matched,0)
  assert.ok(restricted.items.every(i => !i.monitoredSince))
  issues[1].doc = tableDoc(FACT,[sampleFact('45')])
  assert.equal((await alice.scan(false)).monitoring?.matched,19)
  await observeProject(store,reader,project.id,start+hour)
  const next = await alice.scan(false)
  assert.equal(next.items[0].monitoredSince,result.items[0].monitoredSince)
  assert.equal(next.items[1].monitoredSince,new Date(start+hour).toISOString())
  assert.equal(comments.length,0)
  assert.equal(records.size,3)
})

test('failed reads clear previous evidence and in-flight edits invalidate a scheduled check', async () => {
  const { store, project, products, alice, records, populate, entities, storeKey } = teamFixture()
  populate()
  await configureMonitoring(store,project.id,true)
  await observeProject(store, products,project.id,start)
  assert.equal(await observeProject(store,{ ...products, async page(){throw Error('denied')} },project.id,start+hour),'partial')
  assert.equal((await alice.scan(false)).monitoring?.matched,0)
  const relink = {...products,async page(id:string) {
    entities.get(storeKey)!.version++
    return products.page(id)
  }}
  assert.equal(await observeProject(store,relink,project.id,start+2*hour),'changed')
  assert.equal((await alice.scan(false)).monitoring?.lastRun,undefined)
  const disable = {...products,async page(id:string) {
    await configureMonitoring(store,project.id,false)
    return products.page(id)
  }}
  assert.equal(await observeProject(store,disable,project.id),'changed')
  assert.equal(records.size,1)
})

test('scheduled entry paginates enabled projects and only uses the app identity for GET requests', async t => {
  const {store, project, issues, source, records} = teamFixture()
  await configureMonitoring(store,project.id,true)
  await configureMonitoring(store,'10000',true)
  records.set('dg:10000:links', 'bad legacy record')
  for (const method of ['get','set','readProject','remove'] as const) t.mock.method(storage, method, store[method])
  const cursors:string[] = []
  t.mock.method(kvs,'query',() => {
    let second = false
    return {
      where(){ return this },limit(n:number){ assert.equal(n,20); return this },
      cursor(value:string){ cursors.push(value); second = true; return this },
      async getMany(){ return second ? {results:[{key},{key}]} :
        {results:[{key:monitorPrefix+'10000'}, {key:'wrong'}],nextCursor:'next'} },
    }
  })
  const log = t.mock.method(console,'info',()=>{})
  t.mock.method(api,'asUser',()=>{throw Error('No user on scheduler')})
  const paths:string[] = []
  t.mock.method(api,'asApp',()=>({
    async requestJira(path:Route,options?:unknown) {
      assert.equal(options,undefined)
      paths.push(path.value)
      const issue = issues.find(i=>path.value.startsWith('/rest/api/3/issue/'+i.id+'?'))!
      return Response.json({id:issue.id,key:issue.key,fields:{project,description:issue.doc,summary:issue.title,updated:issue.updated}})
    },
    async requestConfluence(path:Route,options?:unknown){
      assert.equal(options,undefined)
      paths.push(path.value)
      assert.equal(path.value,'/wiki/api/v2/pages/204?body-format=atlas_doc_format')
      return Response.json({id:source.id,status:'current',version:{number:source.version},body:{atlas_doc_format:{value:source.doc}}})
    },
  }))
  await monitor()
  assert.deepEqual(cursors,['next'])
  assert.equal(paths.length,5)
  assert.deepEqual(log.mock.calls[0].arguments[1],{complete:1,partial:0,failed:1,deferred:0})
  await monitor()
  assert.equal(paths.length,5)
})

test('project permission request uses the signed-in user and admin permission for the selected project', async t => {
  t.mock.method(api,'asApp',()=>{throw Error('No app identity in UI')})
  t.mock.method(api,'asUser',()=>({
    async requestJira(path:Route) {
      if(path.value.endsWith('/serverInfo')) return Response.json({baseUrl:'https://fictional.example'})
      assert.equal(path.value,'/rest/api/3/mypermissions?projectId=10001&permissions=ADMINISTER_PROJECTS')
      return Response.json({permissions:{ADMINISTER_PROJECTS:{havePermission:true}}})
    },
  }))
  assert.equal(await (await atlassian()).administer!('10001'),true)
})
