import type { Browser } from 'playwright-core'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { PDFDocument } from 'pdf-lib'
import type { RequestData } from '../src/model'
import { teamFixture } from './teamFixture'
import { observeProject } from '../src/monitor'

// Two independent browser sessions use the real Guard with shared in-memory products and storage.
// The caller is selected on the test server. The iframe cannot set the actor.
export async function exerciseTeam(browser: Browser, base: string) {
  const team = teamFixture()
  team.populate()
  const errors: string[] = []
  async function session(actor: 'alice' | 'bob') {
    const page = await browser.newPage({viewport:{width:1200,height:960}, acceptDownloads:true})
    page.setDefaultTimeout(15000)
    page.on('pageerror', e => errors.push(e.message))
    let failNext = actor === 'alice'
    let loseReply = false
    await page.exposeFunction('requestGuard', async (request:RequestData) => {
      if (request.op === 'scan' && failNext) { failNext = false; throw new Error('Simulated service outage') }
      const response = await team[actor].run(request)
      if (loseReply && request.op === 'unlink') {
        loseReply = false
        failNext = true
        throw new Error('Lost reply after commit')
      }
      return response
    })
    await page.route('**/local.ts*', route => route.fulfill({contentType:'application/javascript',
      body:'export const client = { call: data => window.requestGuard(data), rovo:async () => false, open:async () => {} }'}))
    await page.route('**/team-host', route => route.fulfill({contentType:'text/html',
      body:'<style>body{margin:0}iframe{border:none;width:100%;height:100vh}</style><iframe sandbox="allow-scripts allow-same-origin allow-downloads allow-modals" src="/"></iframe>'}))
    await page.goto(base + 'team-host', {timeout:90000})
    const view = page.frameLocator('iframe')
    const click = (name:string) => view.getByRole('button',{name,exact:true}).click()
    const see = (value:string) => view.getByText(value,{exact:true}).first().waitFor()
    const pdf = async (name:string) => {
      const [download] = await Promise.all([page.waitForEvent('download'),
        view.getByRole('link',{name:'Download PDF'}).click()])
      assert.match(download.suggestedFilename(), /^DecisionGuard-EXP-.*\.pdf$/)
      const path = '.artifacts/' + name + '.pdf'
      await download.saveAs(path)
      const doc = await PDFDocument.load(await readFile(path))
      assert.ok(doc.getPageCount() > 1)
    }
    return {page,view,click,see,pdf,fail:() => {failNext = true},loseEdit:() => {loseReply = true}}
  }
  const [a,b] = await Promise.all([session('alice'),session('bob')])
  try {
    await a.see('Simulated service outage')
    await a.click('Retry scan')
    await a.see('1–5 of 20')
    await b.see('1–5 of 20')
    await a.click('Next')
    await a.see('6–10 of 20')
    await a.click('Preview limit change')
    await a.view.locator('.impact-row').filter({hasText:'EXP-120'}).click()
    await a.see('16–20 of 20')
    assert.match(await a.view.locator('.issue[aria-pressed=true]').innerText(),/EXP-120/)
    await a.page.screenshot({path:'.artifacts/team-page.png', animations:'disabled'})
    await a.page.setViewportSize({width:320,height:860})
    assert.ok(await a.view.locator('html').evaluate(el => el.scrollWidth <= el.clientWidth+1))
    await a.view.getByLabel('Filter findings').selectOption('unchecked')
    assert.equal(await a.view.locator('.issue').count(),2)
    await a.click('Clear filter')
    await a.page.setViewportSize({width:1200,height:960})
    a.fail()
    await a.click('Generate release report')
    await a.see('Could not refresh your report')
    await a.click('Retry report')
    await a.view.locator('.report-content').waitFor()
    assert.equal(await a.view.locator('.report-content article').count(),20)
    await a.pdf('team-full')
    await a.click('Close')
    // Draft open in one session when access is revoked in that user's context only.
    await b.click('Review correction')
    await b.see('Post comment')
    team.access.read = false
    await b.click('Post comment')
    await b.view.getByRole('alert').waitFor()
    assert.equal(team.comments.length,0)
    await b.view.getByRole('dialog').getByRole('button',{name:'Rescan',exact:true}).click()
    await b.see('0 checked · 20 unchecked')
    await b.click('Generate release report')
    await b.view.locator('.report-content').waitFor()
    assert.doesNotMatch(await b.view.locator('.report-content').innerText(), /DATA-04|EXP-101|90 days/)
    await b.pdf('team-restricted')
    await b.click('Close')
    team.access.read = true
    await b.click('Scan issues')
    await b.see('18 checked · 2 unchecked')
    // Both views hold the same version. A stale editor must see a refreshed list and explicitly retry.
    for (const user of [a,b]) {
      await user.click('Manage link')
      await user.click('Unlink issue')
    }
    await Promise.all([a.click('Confirm unlink'),b.click('Confirm unlink')])
    const loser = await Promise.race([a,b].map(async user => { await user.see('View refreshed links'); return user }))
    await loser.click('View refreshed links')
    await Promise.all([a.see('1–5 of 19'),b.see('1–5 of 19')])
    assert.equal(team.entities.get(team.storeKey)?.version,4)
    assert.equal(team.entities.get(team.storeKey)?.links.length,19)
    a.loseEdit()
    await a.click('Manage link')
    await a.click('Unlink issue')
    await a.click('Confirm unlink')
    await a.see('The link edit may have succeeded. Retry the scan to verify the current links before editing.')
    assert.equal(await a.view.locator('.issue').count(),0)
    await a.click('Retry scan')
    await a.see('1–5 of 18')
    assert.equal(team.entities.get(team.storeKey)?.version,5)
    await a.click('Background monitoring')
    await a.click('Enable hourly checks')
    await a.see('Waiting for first check')
    await Promise.all([a.page.close(), b.page.close()])
    assert.equal(await observeProject(team.store, team.products, team.project.id), 'complete')
    team.access.read = false
    const [admin,restricted] = await Promise.all([session('alice'),session('bob')])
    try {
      await admin.click('Retry scan')
      await admin.view.getByText(/18 of 18 findings match this scan/).waitFor()
      await restricted.view.getByText(/0 of 18 findings match this scan/).waitFor()
      assert.doesNotMatch(await restricted.view.locator('body').innerText(), /First seen by|DATA-04/)
      await restricted.click('Background monitoring')
      await restricted.click('Turn off monitoring')
      await restricted.see('Only a Jira project administrator can change monitoring from the project dashboard.')
    } finally { await admin.page.close(); await restricted.page.close() }
    assert.deepEqual(errors,[])
    console.log('Two-session browser checks passed for pagination, retries, iframe PDF downloads, page access revocation and stale edits.')
  } finally { await a.page.close(); await b.page.close() }
}
