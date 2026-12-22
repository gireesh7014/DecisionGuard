import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'

// Run against the standalone fictional preview. Deliberately do not import fixtures or the answer key.
async function run() {
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge', headless: true })
  try {
    await mkdir('.artifacts', {recursive:true})
    const page = await browser.newPage({viewport:{width:1200,height:960}})
    page.setDefaultTimeout(12000)
    const click = (name: string) => page.getByRole('button',{name,exact:true}).click()
    const t0 = performance.now()
    await page.goto('http://127.0.0.1:4183/')
    await page.getByText('Action required',{exact:true}).waitFor()
    await click('Setup guide')
    await click('Explore sample workspace')
    await click('Try a timed review')
    const trial = page.getByRole('region',{name:'Timed review'})
    await trial.waitFor()
    console.log('Automated setup from page load (seconds)', ((performance.now()-t0)/1000).toFixed(2))
    const results = []
    for (const order of ['0','1']) {
      await page.getByLabel('First round').selectOption(order)
      const modes = ['Manual','DecisionGuard']
      if (order === '1') modes.reverse()
      for (const mode of modes) {
        for (let step=1; step<=3; step++) {
          await click('Start ' + mode + ' · ' + step + '/3')
          const buttons = trial.locator('.trial-option')
          await buttons.first().waitFor()
          const context = await trial.locator('[aria-live] p').innerText()
          const plans = await buttons.evaluateAll(nodes => nodes.map(node =>
            Array.from(node.children, part => part.textContent ?? '')))
          const limits = Array.from(context.matchAll(/maximum (\d+) days/gi), m => Number(m[1]))
          const eligible = plans.filter(([,duration,label]) => {
            if (mode === 'DecisionGuard') return label === (step === 2 ? 'New conflict' : 'Conflict')
            const days = parseFloat(duration)
            return days > limits.at(-1)! && (step !== 2 || days <= limits[0])
          })
          assert.equal(eligible.length, 1)
          await buttons.filter({hasText:eligible[0][0]}).click()
        }
      }
      const summary = trial.locator('.trial-results')
      await summary.waitFor()
      const report = await summary.innerText()
      assert.equal(report.match(/3\/3 correct/g)?.length,2)
      await trial.scrollIntoViewIfNeeded()
      await trial.screenshot({ path: '.artifacts/timed-review-' + order + '.png', animations:'disabled' })
      console.log('Browser exercise, ' + modes[0] + ' first\n' + report)
      results.push({first:modes[0],report})
      if (order === '0') await click('Start over')
    }
    await writeFile('.artifacts/timed-review.json',JSON.stringify({automated:true, results}, null, 2))
  } finally { await browser.close() }
}
run().catch(error => { console.error(error); process.exitCode = 1 })
