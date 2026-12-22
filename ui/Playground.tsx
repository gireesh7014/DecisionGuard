import { useState } from 'react'
import { hours, regionCode, allowedList } from '../src/compare'
import type { Comparison } from '../src/model'
import { checkExample } from './examples'
import { Trial } from './Trial'

type Example = Parameters<typeof checkExample>[0]

export function Playground({ example }: { example: Example }) {
  const [open, show] = useState(false)
  const [timed, trial] = useState(false)
  const [limit, change] = useState(example.rule[5])
  const [planned, edit] = useState(example.fact[3])
  const [preview, setPreview] = useState<Comparison>()
  const [fixing, fix] = useState(false)
  const [verified, verify] = useState(false)
  const [error, fail] = useState('')
  const [busy, setBusy] = useState(false)
  const region = example.rule[6] === 'region'
  function clear() { setPreview(undefined); verify(false); fix(false); fail('') }
  function reset() { clear(); change(example.rule[5]); edit(example.fact[3]) }
  async function evaluate() {
    if (region ? !allowedList(limit.trim()) : hours(limit.trim(), example.rule[6]) === undefined) {
      fail(region ? 'Enter distinct region codes separated by commas.' : 'Enter a nonnegative limit with up to three decimal places.')
      return
    }
    if (region && planned.trim() && !regionCode.test(planned.trim())) { fail('Use a single planned region code.'); return }
    const rule = example.rule.map((cell,i) => i === 5 ? limit.trim() : cell)
    const fact = example.fact.map((cell,i) => i === 3 ? planned.trim() : cell)
    setBusy(true)
    try {
      const result = await checkExample({ ...example, rule, fact })
      setPreview(result)
      verify(fixing && result.status === 'pass')
      fix(false)
      fail('')
    } catch { fail('Sample check failed. Retry or reset the example.') }
    finally { setBusy(false) }
  }
  function correct() {
    if (!preview) return
    const corrected = preview.allowedRegions?.[0] ?? (example.fact[4] === example.rule[6] ?
      limit.trim() : String(preview.limitHours))
    edit(corrected)
    fix(true)
    setPreview(undefined)
  }
  return <>
    <div className="row sample-actions">
      <button onClick={() => { show(!open); trial(false) }} aria-expanded={open}>{open ? 'Hide editor' : 'Experiment with values'}</button>
      <button className="text" onClick={() => { trial(!timed); show(false) }} aria-expanded={timed}>{timed ? 'Close exercise' : 'Try a timed review'}</button>
    </div>
    {timed && <Trial/>}
    {open && <section className="experiment">
      <h3>What would change?</h3>
      <small>Edits apply only to this example. Switching examples resets them.</small>
      <div className="builder">
        <label>{region ? 'Sample allowed regions' : 'Sample limit (' + example.rule[6] + ')'}
          <input disabled={busy} value={limit} maxLength={100} onChange={e => { clear(); change(e.target.value) }}/></label>
        <label>{region ? 'Sample region' : 'Sample plan (' + example.fact[4] + ')'}
          <input disabled={busy} value={planned} maxLength={100} onChange={e => { clear(); edit(e.target.value) }}/></label>
      </div>
      <div className="row sample-actions">
        <button className="primary" disabled={busy} onClick={evaluate}>{fixing ? 'Verify correction' : 'Preview impact'}</button>
        <button disabled={busy} onClick={reset}>Reset example</button>
      </div>
      {error && <p role="alert" className="error">{error}</p>}
      {fixing && <p role="status">Sample plan updated. Verify against the sample rule.</p>}
      {preview && <div role="status" className={'verdict ' + preview.status}>
        <div><strong>{verified ? 'Sample correction verified' : 'Preview · ' + (preview.status === 'pass' ? 'Matches rule' :
          preview.status === 'conflict' ? 'Conflict' : 'Needs review')}</strong>
          <p>{preview.reason}</p>
          {preview.status !== 'pass' && <button onClick={correct}>Simulate correction</button>}
        </div>
      </div>}
      <small>Setup uses the original example. Customize tables there to use your own values.</small>
    </section>}
  </>
}
