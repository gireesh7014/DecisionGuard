import { useState } from 'react'
import { trialCase, questions } from './trialCases'

type Score = { mode: string; task: number; seconds: number; correct: boolean }

export function Trial() {
  const [order, choose] = useState(0)
  const [scores, setScores] = useState<Score[]>([])
  const [task, setTask] = useState<Awaited<ReturnType<typeof trialCase>>>()
  const [started, start] = useState(0)
  const [busy, loading] = useState(false)
  const [failed, fail] = useState(false)
  const round = Math.floor(scores.length / 3)
  const step = scores.length % 3
  const assisted = round !== order
  const mode = assisted ? 'DecisionGuard' : 'Manual'
  async function begin() {
    loading(true)
    fail(false)
    try {
      const next = await trialCase(round, step)
      setTask(next)
      start(performance.now())
    } catch { fail(true) }
    finally { loading(false) }
  }
  function answer(correct: boolean) {
    const seconds = (performance.now() - started) / 1000
    setScores([...scores, { mode, task: step + 1, seconds, correct }])
    setTask(undefined)
  }
  return <section className="experiment" aria-label="Timed review">
    <h3>Timed review · Fictional plans</h3>
    {!scores.length && !task && <>
      <p>Compare four export plans with and without computed findings. Answer three questions per round. Each timer starts when a question appears and stops when you choose a ticket. Setup time is excluded.</p>
      <label>First round<select value={order} disabled={busy} onChange={e => choose(Number(e.target.value))}>
        <option value="0">Manual</option><option value="1">DecisionGuard</option></select></label>
      <small>Alternate the order between testers. Closing the exercise clears all results.</small>
    </>}
    {failed && <p role="alert">Could not prepare this question. Try again.</p>}
    {round < 2 && !task && <div className="row sample-actions">
      <button className="primary" disabled={busy} onClick={begin}>{busy ? 'Preparing…' : 'Start ' + mode + ' · ' + (step+1) + '/3'}</button>
    </div>}
    {task && <div aria-live="polite">
      <p>{mode} · {task.context}</p><strong>{task.question}</strong>
      {task.rows.map(r => <button key={r.key} className="trial-option" onClick={() => answer(r.answer)}>
        <span>{r.key}</span><span>{r.value} days</span>{assisted && <span>{r.label}</span>}</button>)}
    </div>}
    {round === 2 && <div role="status">
      <p>One paired exercise · {order ? 'DecisionGuard' : 'Manual'} first. Report both time and accuracy. Order and familiarity can affect results.</p>
      <ol>{questions.map(q => <li key={q}>{q}</li>)}</ol>
      <div className="trial-results">{['Manual','DecisionGuard'].map(label => {
        const rows = scores.filter(s => s.mode === label)
        return <section key={label}><strong>{label}</strong>
          <p>{rows.reduce((n,r) => n + r.seconds,0).toFixed(2)} s · {rows.filter(s => s.correct).length}/3 correct</p>
          {rows.map(r => <div key={r.task}>{r.task}. {r.seconds.toFixed(2)} s · {r.correct ? 'Correct' : 'Incorrect'}</div>)}
        </section>
      })}</div>
      <small>This measures reading and selection on preloaded examples only. No results are saved or sent.</small>
      <button onClick={() => { setScores([]); choose(1 - order) }}>Start over</button>
    </div>}
  </section>
}
