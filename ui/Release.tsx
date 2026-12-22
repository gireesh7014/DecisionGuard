import { useEffect, useRef, useState } from 'react'
import { Copy, Download, Sparkles } from 'lucide-react'
import { client } from '@client'
import { briefing, changeNotice, reportText } from '../src/briefing'
import type { Board } from '../src/model'
import { Dialog } from './dialogs'

// A quiet read cannot mark a conflict resolved. Only a change starts a recorded scan.
export function useWatch(board: Board | undefined, paused: boolean, refresh: () => void, failed: () => void) {
  const [notice, notify] = useState('')
  const last = useRef(0)
  useEffect(() => {
    if (!board?.total || paused) return
    let cancelled = false, checking = false
    const previous = board
    async function check() {
      if (document.hidden || checking || Date.now() - last.current < 10000) return
      checking = true
      last.current = Date.now()
      try {
        const latest = await client.call({ op: 'watch' }) as Board
        if (cancelled || document.hidden) return
        const change = changeNotice(previous, latest)
        if (change) {
          notify(change)
          refresh()
        }
      } catch {
        if (!cancelled) { notify(''); failed() }
      } finally { checking = false }
    }
    const timer = window.setInterval(check, 90000)
    window.addEventListener('focus', check)
    document.addEventListener('visibilitychange', check)
    return () => {
      cancelled = true
      clearInterval(timer)
      window.removeEventListener('focus', check)
      document.removeEventListener('visibilitychange', check)
    }
  }, [board, paused])
  return { notice, clear: () => notify('') }
}

function PdfDownload({ board }: { board: Board }) {
  const [url, setUrl] = useState('')
  const [failed, setFailed] = useState(false)
  const [attempt, retry] = useState(0)
  useEffect(() => {
    let disposed = false, objectUrl = ''
    setFailed(false)
    setUrl('')
    import('./reportPdf').then(module => module.reportPdf(board)).then(bytes => {
      if (disposed) return
      objectUrl = URL.createObjectURL(new Blob([new Uint8Array(bytes)], {type:'application/pdf'}))
      setUrl(objectUrl)
    }).catch(() => { if (!disposed) setFailed(true) })
    return () => { disposed = true; if (objectUrl) URL.revokeObjectURL(objectUrl) }
  }, [board,attempt])
  if (failed) return <div><small role="alert">PDF unavailable. Copy the report or try again.</small>
    <button onClick={() => retry(n => n+1)}>Retry PDF</button></div>
  if (!url) return <small role="status">Preparing PDF…</small>
  return <a className="pdf-download" href={url} download={'DecisionGuard-' + board.project.key + '-' + board.scanned.slice(0,10) + '.pdf'}>
    <Download aria-hidden/>Download PDF</a>
}

export function ReleaseReport({ board, close, rovo }: { board: Board; close: () => void; rovo: boolean }) {
  const report = useRef<HTMLTextAreaElement>(null)
  const [feedback, feedbackToUser] = useState('')
  const [opening, setOpening] = useState(false)
  const text = reportText(board)
  const summary = briefing(board)
  const anchor = board.items.find(f => f.key && f.status !== 'unavailable')
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      feedbackToUser('Report copied')
    } catch {
      report.current!.hidden = false
      report.current!.focus()
      report.current!.select()
      feedbackToUser('Report selected. Press Ctrl/Cmd+C to copy.')
    }
  }
  async function explain() {
    if (!anchor) return
    setOpening(true)
    try {
      await client.explain(anchor.key, 'summary')
      feedbackToUser('Check Rovo for fresh results and citations.')
    } catch { feedbackToUser('Could not open Rovo. Check site access or copy the report.') }
    finally { setOpening(false) }
  }
  return <Dialog title="Release report" close={close} busy={opening}>
    <p>{board.project.key} · {new Date(board.scanned).toLocaleString()}<br/>Share only with people who can access the sources.</p>
    <section className="report-content">
      <div className="between"><strong>{summary.disposition}</strong><strong>{summary.coverage}% coverage</strong></div>
      <p>{board.checked} of {board.total} checked · {board.unchecked} unchecked · {summary.conflicts} open · {summary.resolved} resolved</p>
      {board.truncated > 0 && <small>{board.truncated} links outside the scan limit</small>}
      {summary.rows.map((row,i) => <article key={i}>
        <div className="between"><strong>{row.key || 'Restricted'}</strong>
          <span className={'badge ' + (row.key ? board.items.find(f => f.key === row.key)!.status : 'unavailable')}>{row.outcome}</span>
        </div>
        {row.evidence && <strong>{row.evidence}</strong>}
        <p>{row.next}</p>
        {row.key && <small>{row.decision} · Confluence v{row.version}</small>}
        {row.key && !client.demo && <div className="row">
          <button className="text" onClick={() => client.open(row.issueUrl!)}>Open Jira</button>
          <button className="text" onClick={() => client.open(row.pageUrl!)}>Open decision</button>
        </div>}
      </article>)}
      <small>{summary.scope}</small>
    </section>
    <textarea hidden aria-label="Report text" ref={report} readOnly value={text}/>
    <div role="status">{feedback}</div>
    <footer>
      {rovo && anchor && <button className="rovo" disabled={opening} onClick={explain}><Sparkles/>Brief me with Rovo</button>}
      <PdfDownload board={board}/>
      <button className="primary" onClick={copy}><Copy/>Copy report</button>
    </footer>
  </Dialog>
}
