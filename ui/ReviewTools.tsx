import { useEffect, useState } from 'react'
import { AlertTriangle, ArrowRight, CheckCircle2, CircleHelp, GitCompareArrows, Sparkles } from 'lucide-react'
import { client } from '@client'
import type { Board, Finding, Milestone, Question, Timeline } from '../src/model'
import { Dialog } from './dialogs'

type FilterProps = { board: Board; busy: boolean; filterBy: (value: string) => void }
export function Readiness({ board, busy, filterBy, report }: FilterProps & { report: () => void }) {
  const conflicts = board.items.filter(i => i.status === 'conflict').length
  const review = board.unchecked > 0 || board.truncated > 0
  const Icon = conflicts ? AlertTriangle : review ? CircleHelp : CheckCircle2
  return <section aria-label="Release readiness" className={'readiness card ' + (conflicts ? 'conflict' : review ? 'review' : 'pass')}>
    <div className="row readiness-title">
      <span className="tile"><Icon/></span>
      <div><small>Release readiness</small>
        <h2>{conflicts ? 'Action required' : review ? 'Review required' : 'All linked checks passed'}</h2>
      </div>
    </div>
    <div className="scope">
      <div className="between"><span>Coverage</span><strong>{board.checked} checked · {board.unchecked} unchecked</strong></div>
      <div className="segments">{board.items.map((_, i) => <i key={i} className={i < board.checked ? 'filled' : ''}/>)}</div>
    </div>
    <div className="row scope-links">
      {!!conflicts && <button className="text" onClick={() => filterBy('conflict')} disabled={busy}>
        Review {conflicts} {conflicts === 1 ? 'conflict' : 'conflicts'}<ArrowRight/></button>}
      {review && <button className="text muted" onClick={() => filterBy('unchecked')} disabled={busy}>View unchecked issues</button>}
      {!review && !conflicts && <small>Applies only to the linked plans.</small>}
      <button className="text" disabled={busy} onClick={report}>Generate release report<ArrowRight/></button>
    </div>
  </section>
}

export function ForecastResult({ board, clear, busy }: { board: Board; clear: () => void; busy: boolean }) {
  const [confirm, setConfirm] = useState(false)
  const forecast = board.forecast!
  const { state, details } = forecast
  return <section className={'card prediction ' + (state === 'verified' ? 'pass' : state === 'changed' ? 'review' : 'link')} role="status">
    <div className="between">
      <strong className="row"><GitCompareArrows/>{state === 'verified' ? 'Forecast verified' :
        state === 'changed' ? 'Forecast cannot be verified' : 'Forecast saved'}</strong>
      <div className="row">{confirm && <button className="text muted" onClick={() => setConfirm(false)}>Cancel</button>}
        <button className="text" disabled={busy} onClick={() => confirm ? clear() : setConfirm(true)}>
          {confirm ? 'Confirm removal' : 'Remove forecast'}</button></div>
    </div>
    {details && <div className="forecast-values">
      <b>{details.decision} · {details.current} → {details.proposed}</b>
      <span>Predicted conflicts <b>{details.predicted.length}</b></span>
      {details.actual && <span>Actual conflicts <b>{details.actual.length}</b></span>}
      <span>{details.checked} compared · {details.excluded} excluded</span>
    </div>}
    {!!details?.newlyAffected.length && <p>Newly affected · {details.newlyAffected.join(', ')}</p>}
    <p>{forecast.message}</p>
  </section>
}

export function HistoryDialog({ item, close }: { item: Finding; close: () => void }) {
  const [events, update] = useState<Milestone[]>()
  const [error, fail] = useState('')
  useEffect(() => {
    let active = true
    client.call({ op: 'timeline', issueId: item.issueId, fingerprint: item.fingerprint })
      .then(result => { if (active) update((result as Timeline).events) })
      .catch(e => { if (active) fail(e.message || 'Could not load history. Scan again.') })
    return () => { active = false }
  }, [item])
  return <Dialog title={'Decision history · ' + item.key} close={close}>
    <p>Latest observations for this linked check. Times reflect when DecisionGuard recorded each event.</p>
    {error ? <p role="alert" className="error">{error}</p> : !events ? <p role="status">Checking access and history…</p> :
      !events.length ? <p>Scan this issue to start its history.</p> :
      <ol className="history">{events.map((entry, i) => <li key={i}>
        <time dateTime={entry.time}>{new Date(entry.time).toLocaleString()}</time>
        <strong>{entry.title}</strong><p>{entry.detail}</p>
      </li>)}</ol>}
    <footer><button onClick={close}>Done</button></footer>
  </Dialog>
}

export function Analyst({ item, panel, close, impact }: {
  item: Finding; panel: boolean; close: () => void; impact: () => void
}) {
  const [waiting, set] = useState<Question>()
  const [error, fail] = useState('')
  async function ask(question: Question) {
    set(question)
    fail('')
    try { await client.explain(item.key, question); close() }
    catch { fail('Could not open Rovo. Check your site access and try again.') }
    finally { set(undefined) }
  }
  function option(id: Question, title: string) {
    return <button disabled={!!waiting} onClick={() => ask(id)}><Sparkles/>{waiting === id ? 'Opening Rovo…' : title}<ArrowRight/></button>
  }
  return <Dialog title="Ask DecisionGuard Analyst" close={close} busy={!!waiting}>
    <p>Rovo checks current evidence with your access. You review any suggested changes.</p>
    <h3>{item.key} · {item.title}</h3>
    <div className="questions">
      {option('explain', item.status === 'conflict' ? 'Explain this conflict' : 'Explain this finding')}
      {option('changes', 'What changed in the latest comparison?')}
      {item.status === 'conflict' && option('draft', 'Draft a correction plan')}
      {item.limitHours !== undefined && <button disabled={!!waiting} onClick={impact}><GitCompareArrows/>Explore a different limit<ArrowRight/></button>}
    </div>
    {!panel && <><h3>Linked project issues</h3><div className="questions">
      {option('priority', 'Which issues need attention first?')}
      {option('summary', 'Summarize the release review')}
    </div></>}
    {error && <p role="alert" className="error">{error}</p>}
  </Dialog>
}
