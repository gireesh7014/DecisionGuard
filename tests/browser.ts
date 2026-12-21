import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { strict as assert } from 'node:assert'

async function main() {
  const server = await createServer({ mode: 'preview-local', server: { host: '127.0.0.1', port: 0 } })
  await server.listen()
  try {
    const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge', headless: true })
    try {
      const p = await browser.newPage({ viewport: { width: 1360, height: 900 } })
      const errors: string[] = []
      p.on('pageerror', error => errors.push(error.message))
      p.setDefaultTimeout(12000)
      // Vite can spend longer than an interaction timeout prebundling on a cold Windows checkout.
      await p.goto(server.resolvedUrls!.local[0], { waitUntil: 'domcontentloaded', timeout: 120_000 })
      const button = (name: string) => p.getByRole('button', { name, exact: true })
      const click = (name: string) => button(name).click()
      const see = (value: string) => p.getByText(value, { exact: true }).first().waitFor()
      await p.getByText('2 checked · 2 unchecked', { exact: true }).waitFor({ timeout: 90_000 })
      assert.equal(await p.locator('.issue').count(), 4)
      assert.ok(await button('Explain with Rovo').isDisabled())
      await p.screenshot({ path: '.artifacts/desktop.png', fullPage: true, animations: 'disabled' })
      await see('Action required')
      await click('View unchecked issues')
      assert.equal(await p.locator('.issue').count(), 2)
      assert.equal(await p.getByLabel('Filter findings').inputValue(), 'unchecked')
      await p.locator('.stat').filter({ hasText: 'Conflicts' }).click()
      assert.equal(await p.locator('.issue').count(), 1)
      await click('Clear filter')
      await click('Preview limit change')
      await p.getByLabel('Proposed maximum').fill('14')
      await see('New conflict')
      const rovoProposal = 'Explain this proposed change with Rovo'
      assert.ok(await button(rovoProposal).isDisabled())
      assert.equal(await p.getByLabel('Proposed maximum').inputValue(), '14')
      await p.screenshot({ path: '.artifacts/impact.png', fullPage: true, animations: 'disabled' })
      await p.locator('.impact-row').filter({ hasText: 'EXP-102' }).click()
      await see('No conflict found in supported checks')
      await p.locator('.issue').first().click()
      await click('Setup guide')
      assert.equal(await p.locator('table:visible').count(), 2)
      // Inspect the actual ClipboardItem without overwriting the user's clipboard.
      await p.evaluate(() => {
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
          async write([item]: ClipboardItem[]) {
            document.body.dataset.html = await (await item.getType('text/html')).text()
            document.body.dataset.plain = await (await item.getType('text/plain')).text()
          },
        } })
      })
      const example = p.getByLabel('2. Choose a Jira example')
      for (const [id, subject, value] of [['conflict','customer_export','90'], ['pass','customer_export','30'],
        ['review','customer_export',''], ['unrelated','database_backup','90']]) {
        await example.selectOption(id)
        await click('Copy heading and table')
        await see('Copied')
        const {html, plain} = await p.evaluate(() => ({ ...document.body.dataset }))
        assert.match(html!, /^<h2>Implementation facts<\/h2><table>/)
        assert.equal(plain, 'Implementation facts\ndecisionId\tsubject\tattribute\tplannedValue\tunit\n' +
          `DATA-04\t${subject}\tretention\t${value}\tdays`)
      }
      await example.selectOption('conflict')
      await p.screenshot({ path: '.artifacts/setup.png', fullPage: true, animations: 'disabled' })
      await p.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }))
      await click('Copy heading and table')
      await see('Press Ctrl/Cmd+C')
      assert.match(await p.evaluate(() => window.getSelection()?.toString() ?? ''), /Implementation facts[\s\S]+DATA-04/)
      await p.keyboard.press('Escape')
      await click('Link issue')
      await p.getByLabel('Issue key').fill('EXP-101, EXP-102, EXP-103, EXP-104')
      await p.getByLabel('Confluence page URL or ID').fill('204')
      await click('Find decisions')
      await click('Save and scan')
      await p.locator('dialog').waitFor({ state: 'hidden' })
      await p.locator('.issue').filter({ hasText: 'EXP-101' }).click()
      await click('Preview limit change')
      assert.ok(await button('Save forecast').isDisabled())
      await p.getByLabel('Proposed maximum').fill('14')
      await click('Save forecast')
      await see('Forecast saved')
      await see('Newly affected · EXP-102')
      await click('Review correction')
      await see('Simulate comment')
      await p.screenshot({ path: '.artifacts/review.png', fullPage: true, animations: 'disabled' })
      await click('Simulate a changed rule before posting')
      await click('Simulate comment')
      await p.getByRole('alert').filter({ hasText: 'Rescan' }).waitFor()
      await p.locator('dialog').getByText('Rescan', { exact: true }).click()
      await see('14 days')
      await see('Forecast verified')
      await p.screenshot({ path: '.artifacts/forecast-verified.png', fullPage: true, animations: 'disabled' })
      await click('Review correction')
      await click('Simulate comment')
      await see('Comment confirmed')
      await p.locator('dialog footer').getByText('Close').click()
      await click('Edit demo sources')
      await p.getByLabel('Planned days').fill('14')
      await click('Save Jira fact')
      await click('Rescan')
      await see('Resolved on rescan')
      await see('Forecast cannot be verified')
      await click('Decision history')
      await see('Correction posted')
      await see('Forecast verified on rescan')
      await see('Resolution verified')
      await p.screenshot({ path: '.artifacts/history.png', fullPage: true, animations: 'disabled' })
      await p.keyboard.press('Escape')
      await click('Remove forecast')
      await click('Confirm removal')
      await p.locator('.prediction').waitFor({ state: 'hidden' })
      await click('Edit demo sources')
      await click('Revoke page access')
      await click('Rescan')
      await see('0 checked · 4 unchecked')
      await see('Review required')
      assert.equal(await button('Decision history').count(), 0)
      assert.equal(await p.locator('.issue').filter({ hasText: 'DATA-04' }).count(), 0)
      await click('Edit demo sources')
      await click('Reset preview')
      await see('2 checked · 2 unchecked')
      await p.getByLabel('Filter findings').selectOption('unrelated')
      await see('No matching checks')
      await p.getByLabel('Filter findings').selectOption('all')
      await p.locator('.issue').first().click()
      for (const width of [1024, 768, 390, 320]) {
        await p.setViewportSize({ width, height: 844 })
        assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'horizontal overflow at ' + width)
        if (width === 390) await p.screenshot({ path: '.artifacts/mobile.png', fullPage: true, animations: 'disabled' })
      }
      const fits = async (where: string) => assert.ok(await p.evaluate(() => {
        const d = document.querySelector('dialog')
        return document.documentElement.scrollWidth <= innerWidth && (!d || d.scrollWidth <= d.clientWidth + 1)
      }), 'horizontal overflow in ' + where)
      await click('Link issue')
      await p.getByLabel('Issue key').fill('EXP-101')
      await p.getByLabel('Confluence page URL or ID').fill('bad-link')
      await click('Find decisions')
      await p.getByRole('alert').waitFor()
      assert.equal(await p.getByLabel('Issue key').inputValue(), 'EXP-101')
      assert.equal(await p.getByLabel('Confluence page URL or ID').inputValue(), 'bad-link')
      await fits('invalid link form')
      await p.keyboard.press('Escape')
      assert.ok(await button('Link issue').evaluate(el => document.activeElement === el))
      for (const name of ['Setup guide','Edit demo sources','Review correction','Preview limit change']) {
        await click(name)
        await p.getByRole('dialog').waitFor()
        if (name === 'Setup guide') await p.getByLabel('Setup status').getByText('Live site only').waitFor()
        if (name === 'Preview limit change') {
          await p.getByLabel('Proposed maximum').fill('-1')
          await p.getByRole('alert').waitFor()
          assert.ok(await button(rovoProposal).isDisabled())
          await p.getByLabel('Proposed maximum').fill('14')
          await see('New conflict')
        }
        await fits(name)
        await p.keyboard.press('Escape')
        await p.locator('dialog').waitFor({ state: 'hidden' })
      }
      await p.emulateMedia({ reducedMotion: 'reduce' })
      assert.equal(await p.locator('.track > div').first().evaluate(el => getComputedStyle(el).animationName), 'none')
      for (let n = 0; n < 4; n++) {
        await click('Manage link')
        await click('Unlink issue')
        await click('Confirm unlink')
        await p.locator('dialog').waitFor({ state: 'hidden' })
        if (n === 2) await see('Review required')
      }
      await see('Link your first decision')
      await fits('first use')
      assert.ok(await p.locator('.empty img').evaluate(img => (img as HTMLImageElement).naturalWidth > 0))
      await p.screenshot({ path: '.artifacts/first-use.png', fullPage: true, animations: 'disabled' })
      await click('Explore sample workspace')
      await p.locator('.examples button').first().waitFor()
      assert.equal(await p.locator('.examples button').count(), 5)
      await p.locator('.examples button').nth(2).click()
      await see('No conflict found in supported checks')
      await p.locator('.examples button').nth(3).click()
      await see('us-east-1 is outside the approved storage regions.')
      await fits('sample workspace')
      await p.setViewportSize({ width: 1120, height: 860 })
      await p.screenshot({ path: '.artifacts/examples.png', fullPage: true, animations: 'disabled' })
      await click('Set up this example')
      assert.equal(await p.getByLabel('Example to copy').inputValue(), '4')
      await click('Next to Jira')
      await see('us-east-1')
      await click('Back')
      assert.equal(await p.getByLabel('Example to copy').inputValue(), '4')
      await p.getByLabel('Example to copy').selectOption('0')
      await click('Next to Jira')
      await click('Review setup')
      await click('Open link form')
      await p.getByLabel('Issue key').fill('EXP-102')
      await p.getByLabel('Confluence page URL or ID').fill('204')
      await click('Find decisions')
      await click('Save and scan')
      await see('All linked checks passed')
      await p.setViewportSize({width: 320, height: 844})
      // Instrument the test browser only. No extra modes or simulated agent answers ship in the UI.
      await p.route('**/local.ts*', async route => {
        const response = await route.fetch()
        await route.fulfill({ response, body: await response.text() + `
          const realCall = client.call
          client.call = async (req) => {
            const board = await realCall(req)
            if (req.op !== 'scan') return board
            const long = 'UnbrokenTitle'.repeat(22)
            board.project.name = long
            board.items[0].title = long
            board.items[0].pageTitle = long
            if (location.search.includes('panel')) {
              board.issueKey = board.items[0].key
              board.items = board.items.slice(0, 1)
              board.total = board.checked = 1
              board.unchecked = 0
            }
            return board
          }
          client.demo = undefined
          client.theme = async () => {
            document.documentElement.setAttribute('data-color-mode','dark')
            document.documentElement.style.setProperty('--ds-surface','#17202e')
            document.documentElement.style.setProperty('--ds-text','#f1f2f4')
          }
          client.rovo = async () => true
          client.explain = async (key,question) => { document.body.dataset.question = key + '/' + question }
          client.explainChange = async (key,value,unit) => {
            document.body.dataset.request = [key,value,unit].join('/')
            throw Error('Host launch failure')
          }
        ` })
      })
      for (const mode of ['project','panel']) {
        await p.goto(server.resolvedUrls!.local[0] + '?' + mode)
        await button('Preview limit change').waitFor()
        assert.equal(await p.locator('.panel').count(), mode === 'panel' ? 1 : 0)
        assert.equal(await p.locator('.evidence').evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(23, 32, 46)')
        if (mode === 'project') {
          for (const selector of ['html', '.issue[aria-pressed=true]', '.verdict']) {
            const background = await p.locator(selector).first().evaluate(el => getComputedStyle(el).backgroundColor)
            assert.ok(Number(background.match(/\d+/)?.[0]) < 100, 'dark background on ' + selector)
          }
          await p.screenshot({ path: '.artifacts/dark.png', fullPage: true, animations: 'disabled' })
        }
        await p.locator('summary').first().click()
        await fits(mode + ' long source titles')
        await click('Explain with Rovo')
        await fits(mode + ' analyst')
        assert.equal(await button('Summarize the release review').count(), mode === 'panel' ? 0 : 1)
        await click(mode === 'panel' ? 'Draft a correction plan' : 'Summarize the release review')
        assert.equal(await p.locator('body').getAttribute('data-question'), 'EXP-101/' + (mode === 'panel' ? 'draft' : 'summary'))
        await click('Preview limit change')
        assert.equal(await button('Save forecast').count(), mode === 'panel' ? 0 : 1)
        await p.getByLabel('Proposed maximum').fill('14')
        if (mode === 'panel') await p.getByText('This panel shows one issue.', { exact: false }).waitFor()
        await click(rovoProposal)
        await p.getByRole('alert').filter({ hasText: 'Could not open Rovo' }).waitFor()
        assert.equal(await p.locator('body').getAttribute('data-request'), 'EXP-101/14/days')
        assert.equal(await p.getByLabel('Proposed maximum').inputValue(), '14')
        await fits(mode + ' host error')
        await p.keyboard.press('Escape')
        await click('Review correction')
        await see('Post comment')
        await fits(mode + ' long issue title')
        await p.keyboard.press('Escape')
      }
      assert.deepEqual(errors, [])
      console.log('Browser checks passed: setup, linking, preview, stale rejection, confirmation, resolution, access, filtering and responsive layout.')
    } finally { await browser.close() }
  } finally { await server.close() }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
