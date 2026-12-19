import { useState } from 'react'
import { ArrowRight, GitCompareArrows } from 'lucide-react'
import { projectLimit } from '../src/impact'
import { type Board, type Finding, message } from '../src/model'
import { Dialog } from './dialogs'

export function Impact({board, item, close, inspect}: {
  board: Board; item: Finding; close: () => void; inspect: (key: string) => void
}) {
  const [value, setValue] = useState(item.rule!.cells[5])
  const [unit, setUnit] = useState(item.rule!.cells[6].toLowerCase().startsWith('hour') ? 'hours' : 'days')
  const [current] = useState(value + ' ' + unit)
  let result
  let error = ''
  try { result = projectLimit(board, item, value, unit) }
  catch (e) { error = message(e) }
  return <Dialog title="Preview a limit change" close={close}>
    <div className="impact-scope"><GitCompareArrows/><div>
      <strong>{item.decisionId} · {item.pageTitle}</strong>
      <small>Confluence v{item.version} · Approved maximum {current}</small>
    </div></div>
    <div className="row proposed">
      <label>Proposed maximum<input autoFocus inputMode="decimal" value={value} maxLength={13}
        onFocus={e => e.currentTarget.select()} onChange={e => setValue(e.target.value)}/></label>
      <label>Unit<select value={unit} onChange={e => setUnit(e.target.value)}>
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
      {result.comparisons.map(row => <button key={row.key} className="impact-row" onClick={() => inspect(row.key)}>
        <span>{row.key}</span><span>{row.planned}</span>
        <span className={'badge ' + (row.after ? 'conflict' : 'pass')}>{row.effect}</span>
        <ArrowRight/>
      </button>)}
      {!!result.excluded && <small>Excludes issues without a completed check against this exact decision.</small>}
    </div>}
    <footer><small>Hypothetical only · Based on the scan at {new Date(board.scanned).toLocaleTimeString()}. No records change.</small>
      <button onClick={close}>Done</button></footer>
  </Dialog>
}
