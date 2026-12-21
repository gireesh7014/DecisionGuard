import { useState } from 'react'
import { client } from '@client'
import { ArrowRight, GitCompareArrows, Sparkles } from 'lucide-react'
import { projectLimit } from '../src/impact'
import { type Board, type Finding, message } from '../src/model'
import { Dialog } from './dialogs'

export function Impact({board, item, close, inspect, rovo}: {
  board: Board; rovo: boolean; item: Finding; close: () => void; inspect: (key: string) => void
}) {
  const [value, setValue] = useState(item.rule!.cells[5])
  const [unit, setUnit] = useState(item.rule!.cells[6].toLowerCase().startsWith('hour') ? 'hours' : 'days')
  const [current] = useState(value + ' ' + unit)
  const [busy, setBusy] = useState(false)
  const [launch, setLaunch] = useState<'idle' | 'opened' | 'failed'>('idle')
  let result: ReturnType<typeof projectLimit> | undefined
  let error = ''
  try { result = projectLimit(board, item, value, unit) }
  catch (e) { error = message(e) }
  async function explain() {
    if (!result || !rovo || busy || client.demo) return
    setBusy(true)
    setLaunch('idle')
    try {
      await client.explainChange(item.key, value, unit, result)
      setLaunch('opened')
    } catch {
      setLaunch('failed')
    } finally { setBusy(false) }
  }
  return <Dialog title="Preview a limit change" close={close} busy={busy}>
    <div className="impact-scope"><GitCompareArrows/><div>
      <strong>{item.decisionId} · {item.pageTitle}</strong>
      <small>Confluence v{item.version} · Approved maximum {current} · Read-only preview</small>
    </div></div>
    <div className="row proposed">
      <label>Proposed maximum<input disabled={busy} autoFocus inputMode="decimal" value={value} maxLength={13}
        onFocus={e => e.currentTarget.select()} onChange={e => { setValue(e.target.value); setLaunch('idle') }}/></label>
      <label>Unit<select disabled={busy} value={unit} onChange={e => { setUnit(e.target.value); setLaunch('idle') }}>
        <option value="days">Days</option><option value="hours">Hours</option>
      </select></label>
    </div>
    {error && <p role="alert" className="error">{error}</p>}
    {result && <div aria-live="polite">
      <div className="impact-overview">
        <div><small>Current conflicts</small><strong>{result.before}</strong></div><ArrowRight/>
        <div><small>Projected conflicts</small><strong>{result.after}</strong></div>
      </div>
      <p><strong>{result.newlyAffected.length} new {result.newlyAffected.length === 1 ? 'conflict' : 'conflicts'}</strong> · {result.checked} compared · {result.excluded} excluded</p>
      {result.comparisons.map(row => <button key={row.key} disabled={busy} className="impact-row" onClick={() => inspect(row.key)}>
        <span>{row.key}</span><span>{row.planned}</span>
        <span className={'badge ' + (row.after ? 'conflict' : 'pass')}>{row.effect}</span>
        <ArrowRight/>
      </button>)}
      {!!result.excluded && <small>Excludes issues without a completed check against this exact decision.</small>}
    </div>}
    <div className="proposal-agent">
      <button className="rovo" onClick={explain} disabled={busy || !result || !rovo || !!client.demo}>
        <Sparkles/>{busy ? 'Opening Rovo…' : 'Explain this proposed change with Rovo'}</button>
      <small>{client.demo ? 'Rovo requires a connected Atlassian site.' : !rovo ? 'Rovo is unavailable here. You can still inspect the preview.' :
        board.issueKey ? 'This panel shows one issue. Rovo checks the linked project. Compare results on the project page.' :
        'Rovo reads the latest sources. Rescan if its results differ from this preview.'}</small>
      {launch === 'failed' && <p className="error" role="alert">Could not open Rovo. Check your site access and try again. Your proposal is unchanged.</p>}
      {launch === 'opened' && <p role="status">Check the Rovo conversation for tool activity and source links.</p>}
    </div>
    <footer><small>Hypothetical only · Based on the scan at {new Date(board.scanned).toLocaleTimeString()}. No records change.</small>
      <button disabled={busy} onClick={close}>Done</button></footer>
  </Dialog>
}
