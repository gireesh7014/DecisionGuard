import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowRight, BookOpen, Check, Copy, ExternalLink, FileCheck2, FlaskConical, Link2, MessageSquareText, RefreshCw, X } from 'lucide-react'
import { client } from '@client'
import { RULE, FACT, sampleFact, sampleRule } from '../src/templates'
import { LIMIT, LINK_BATCH, type Board, type Draft, type Finding, type Inspection, type Receipt } from '../src/model'

export function Dialog({ title, close, children, busy = false }: { title: string; close: () => void; children: ReactNode; busy?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const trigger = document.activeElement
    const el = ref.current!
    el.showModal()
    el.querySelector<HTMLInputElement>('input:not(:disabled)')?.focus()
    return () => {
      el.close()
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus()
    }
  }, [])
  return <dialog ref={ref} aria-busy={busy} aria-labelledby="dialog-title" onCancel={e => { e.preventDefault(); if (!busy) close() }}
    >
    <section className="modal">
      <header className="between"><h2 id="dialog-title">{title}</h2><button className="icon" aria-label="Close" disabled={busy} onClick={close}><X /></button></header>
      {children}
    </section>
  </dialog>
}
export function Template({ name, rows, jira = false }: { name: string; rows: string[][]; jira?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const [copied, set] = useState('')
  async function copy() {
    try {
      const text = (jira ? 'Implementation facts\n' : '') + rows.map(r => r.join('\t')).join('\n')
      await navigator.clipboard.write([new ClipboardItem({
        'text/plain': new Blob([text], { type: 'text/plain' }),
        'text/html': new Blob([ref.current!.innerHTML], { type: 'text/html' }),
      })])
      set('Copied')
    } catch {
      const range = document.createRange()
      range.selectNodeContents(ref.current!)
      window.getSelection()?.removeAllRanges()
      window.getSelection()?.addRange(range)
      set('Press Ctrl/Cmd+C')
    }
  }
  return <div className="template">
    <div className="between"><strong>{name}</strong><button className="text" onClick={copy}>{copied === 'Copied' ? <Check/> : <Copy/>}<span aria-live="polite">{copied || (jira ? 'Copy heading and table' : 'Copy table')}</span></button></div>
    <div className="scroll" ref={ref}>{jira && <h2>Implementation facts</h2>}<table><thead><tr>{rows[0].map(v => <th key={v}>{v}</th>)}</tr></thead>
      <tbody>{rows.slice(1).map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j}>{v}</td>)}</tr>)}</tbody></table></div>
  </div>
}
export function SetupStatus({ board, rovo }: { board?: Board; rovo?: boolean }) {
  const sources = board?.items.filter(item => !!item.pageUrl).length ?? 0
  const total = board?.total ?? 0
  return <ul className="setup-status" aria-label="Setup status">
    <li><strong>Jira</strong>{board ? board.project.name : 'No project verified'}</li>
    <li><strong>Confluence</strong>{!board ? 'Not checked' : !total ? 'Link a published page' :
      sources ? `${sources} of ${total} linked checks read the page` : 'Check source access'}</li>
    <li><strong>Scan</strong>{!board || !total ? 'Waiting for links' : `${board.checked} checked · ${board.unchecked} unchecked`}</li>
    {!!total && <li><strong>Decision rows</strong>{!sources ? 'Check source access' :
      board?.items.some(item => item.status === 'review') ? 'Review flagged tables' :
      board?.checked ? 'Supported comparison found' : 'Check subject and attribute'}</li>}
    <li><strong>Rovo</strong>{client.demo ? 'Live site only' : rovo === undefined ? 'Checking availability…' :
      rovo ? 'Enabled on site' : 'Unavailable here'}</li>
  </ul>
}

export function Guide({ board, rovo }: { board?: Board; rovo?: boolean }) {
  const [example, choose] = useState('conflict')
  const examples = [
    ['conflict', 'Conflict · 90 days', sampleFact()],
    ['pass', 'Matches rule · 30 days', sampleFact('30')],
    ['review', 'Needs review · missing duration', sampleFact('')],
    ['unrelated', 'No match · database backup', sampleFact('90', 'database_backup')],
  ] as const
  const fact = examples.find(([id]) => id === example)![2]
  return <>
    <SetupStatus board={board} rovo={rovo}/>
    <p>Use Jira and Confluence on the same site. Paste these fictional examples as editable tables, with one row per decision ID.</p>
    <Template name="1. Publish in Confluence" rows={[RULE, sampleRule]} />
    <p>Use approved numeric maximums (≤ written as <code>&lt;=</code>) in hours or days. One day equals 24 hours.</p>
    <details><summary>Allowed storage regions</summary>
      <Template name="Confluence" rows={[RULE, ['DATA-05', 'approved', 'customer_export', 'storage_region', 'in', 'eu-west-1,eu-north-1', 'region']]} />
      <Template name="Jira" jira rows={[FACT, ['DATA-05', 'customer_export', 'storage_region', 'us-east-1', 'region']]} />
    </details>
    <label>2. Choose a Jira example
      <select value={example} onChange={event => choose(event.target.value)}>
        {examples.map(([id, label]) => <option value={id} key={id}>{label}</option>)}
      </select>
    </label>
    <Template key={example} name="Jira description" jira rows={[FACT, fact]} />
    <p>Paste into the description of a new issue. Keep the <strong>Implementation facts</strong> heading and field order. To try all four outcomes, create a separate issue for each example.</p>
    <h3>3. Link and scan</h3>
    <p>On the project page, select <strong>Link issue</strong>. Enter up to {LINK_BATCH} issue keys separated by commas and the published page URL. Select <strong>Find decisions</strong>, choose DATA-04 for these examples, then <strong>Save and scan</strong>. You need Edit Issues permission. Each issue can have one decision.</p>
    {client.demo && <p className="notice">Local preview uses EXP-101 through {client.demo.lastIssueKey} and page ID 204. Changes reset on reload.</p>}
  </>
}

export function LinkForm({ board, item, saved, close, unconfirmed }: {
  board: Board; item?: Finding; saved: (b: Board) => void; close: () => void; unconfirmed: () => void
}) {
  const [key, setKey] = useState(board.issueKey ?? item?.key ?? '')
  const [page, setPage] = useState(item?.pageId ?? '')
  const [info, setInfo] = useState<Inspection>()
  const [decisionId, choose] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const existing = info?.issues.filter(issue => board.items.some(i => i.key === issue.key)).map(issue => issue.key)
  const multiple = !item && !board.issueKey
  const excess = multiple && info ? board.total + info.issues.length - (existing?.length ?? 0) - LIMIT : 0
  const [confirmRemove, setConfirmRemove] = useState(false)
  const [refresh, setRefresh] = useState<Board>()
  const dismiss = () => refresh ? saved(refresh) : close()
  async function change(write: () => Promise<Board>) {
    try {
      const next = await write()
      if (!next.linkNotice) return saved(next)
      setRefresh(next)
      setError(next.linkNotice)
    } catch (error) {
      setError((error as Error).message)
      // A transport failure can follow a committed write. Refresh before offering another edit.
      try { setRefresh(await client.call({ op: 'scan' }) as Board) }
      catch { return unconfirmed() }
    }
    setInfo(undefined)
    setConfirmRemove(false)
  }
  async function submit() {
    if (busy || refresh || confirmRemove || excess > 0) return
    setBusy(true)
    setError('')
    try {
      if (info) {
        await change(() => client.call({ op: 'link', linkVersion: board.linkVersion, key, page: info.pageId, decisionId }) as Promise<Board>)
      } else {
        const result = await client.call({ op: 'inspect', key, page }) as Inspection
        setInfo(result)
        choose(result.ids[0])
      }
    } catch (e) { setError((e as Error).message) }
    finally { setBusy(false) }
  }
  return <Dialog title={item ? 'Manage link' : 'Link issue'} close={dismiss} busy={busy}>
    <form aria-busy={busy} onSubmit={event => { event.preventDefault(); void submit() }}>
      <p>{multiple ? `Link up to ${LINK_BATCH} issues at once. Separate keys with commas. ${board.total} of ${LIMIT} project links used.` : 'Choose one decision for this issue.'} Use a published Confluence page on the same site as {board.project.name}.</p>
      {excess > 0 && <p role="alert" className="error">Remove {excess} new selections or unlink existing issues to stay within {LIMIT} links.</p>}
      {client.demo && <p className="notice">Try EXP-101 through {client.demo.lastIssueKey} with page ID 204.</p>}
      <label>Issue key{multiple ? 's' : ''}<input required disabled={busy || !multiple || !!refresh} value={key} placeholder={multiple ? 'EXP-101, EXP-102' : 'EXP-101'} onChange={e => { setKey(e.target.value); setInfo(undefined) }} /></label>
      <label>Confluence page URL or ID<input required disabled={busy || !!refresh} value={page} placeholder="Paste a page URL or numeric ID" onChange={e => { setPage(e.target.value); setInfo(undefined) }} /></label>
      {info && <>
        <p><strong>{info.page} · v{info.version}</strong></p>
        {info.issues.map(issue => <div key={issue.key}><strong>{issue.key}</strong> · {issue.title}</div>)}
        <label>Decision ID<select disabled={busy} value={decisionId} onChange={e => choose(e.target.value)}>{info.ids.map(id => <option key={id}>{id}</option>)}</select></label>
        {!!existing?.length && <p>This will replace the current link for {existing.join(', ')}.</p>}
      </>}
      {info && !busy && !refresh && <button type="button" className="text" onClick={() => { setInfo(undefined); setError('') }}>Back to link details</button>}
      {busy && <small role="status">Checking the selected issues and decision…</small>}
      {error && <p role="alert" className="error">{error}</p>}
      {confirmRemove && <p className="notice">Unlink {item?.key} from project scans? Source documents will stay unchanged.</p>}
      {refresh ? <footer><button type="button" className="primary" onClick={dismiss}>View refreshed links</button></footer> : <footer>
        {item && <button type="button" disabled={busy} className="text danger" onClick={async () => {
          if (!confirmRemove) { setConfirmRemove(true); return }
          setBusy(true)
          try { await change(() => client.call({ op: 'unlink', linkVersion: board.linkVersion, issueId: item.issueId }) as Promise<Board>) }
          finally { setBusy(false) }
        }}>{confirmRemove ? 'Confirm unlink' : 'Unlink issue'}</button>}
        {confirmRemove ? <button type="button" disabled={busy} onClick={() => setConfirmRemove(false)}>Cancel</button> :
        <button className="primary" disabled={busy || excess > 0}>{busy ? 'Checking…' : info ? 'Save and scan' : 'Find decisions'}{info ? <Link2/> : <ArrowRight/>}</button>}
      </footer>}
    </form>
  </Dialog>
}

export function Review({ item, draft, close, scan, stale }: {
  item: Finding; draft: Draft; close: () => void; scan: () => void; stale: () => void
}) {
  const [result, set] = useState<Receipt>()
  const [error, setError] = useState('')
  const [busy, start] = useState(false)
  const [simulated, simulate] = useState(false)
  async function post() {
    start(true)
    setError('')
    try {
      set(await client.call({ op: result?.uncertain ? 'reconcile' : 'post', draft }) as Receipt)
    } catch (error) {
      setError((error as Error).message)
      stale()
    } finally { start(false) }
  }
  return <Dialog title={result?.commentId ? 'Comment confirmed' : 'Review correction'} close={close} busy={busy}>
    <div className="row target"><MessageSquareText/><strong>{item.key}</strong> {item.title}</div>
    {result?.commentId ? <>
      <div className="success"><FileCheck2/>{client.demo ? 'Simulated comment saved in this preview.' : 'Jira confirmed your comment.'}</div>
      <p>The receipt confirms delivery only. Rescan to check whether the Jira fact now matches the decision.</p>
      {!client.demo && <button className="text" onClick={() => client.open(result.url!)}>Open comment #{result.commentId}<ExternalLink/></button>}
    </> : result?.uncertain ? <p className="notice" role="status">Jira has not confirmed delivery. Use Check delivery to look for the original comment. Repeat posting is blocked.</p> : !error && <>
      <p>{client.demo ? 'Local simulation. Nothing will be sent to Jira.' : 'You will post this exact comment under your name. Check that everyone who can read this issue may see the decision details.'}</p>
      <article className="draft">{draft.text}</article>
      {client.demo && !result && <button className="text" disabled={simulated || busy} onClick={() => {
        client.demo!.mutate('rule', item.key); simulate(true); stale()
      }}><FlaskConical/>{simulated ? 'Rule changed since preview' : 'Simulate a changed rule before posting'}</button>}
    </>}
    {error && <p role="alert" className="error">{error}</p>}
    <footer>
      <button disabled={busy} onClick={close}>{result?.commentId ? 'Close' : 'Cancel'}</button>
      {(error && !result?.uncertain) || result?.commentId ? <button className="primary" onClick={scan}><RefreshCw/>Rescan</button>
        : <button className="primary" disabled={busy} onClick={post}><MessageSquareText/>{busy ? 'Checking…' : result?.uncertain ? 'Check delivery' : client.demo ? 'Simulate comment' : 'Post comment'}</button>}
    </footer>
  </Dialog>
}
export function Simulation({ item, close, change }: { item?: Finding; close: () => void; change: (value: string) => void }) {
  const key = item?.key ?? 'EXP-101'
  const [value, edit] = useState(client.demo!.value(key))
  const comments = client.demo!.comments(key)
  return <Dialog title="Local preview" close={close}>
    <p>These are editable fictional records. Try a change, then scan to see its effect. Reloading resets this preview.</p>
    <h3>{key} · {item?.title}</h3>
    <form className="row simulate" onSubmit={e => { e.preventDefault(); change('fact:' + value) }}>
      <label>Planned days<input value={value} onChange={e => edit(e.target.value)} maxLength={40} /></label>
      <button className="primary">Save Jira fact</button>
    </form>
    <h3 className="row"><BookOpen/>Confluence · DATA-04</h3>
    <div className="options">
      <button onClick={() => change('rule')}>Change maximum</button>
      <button onClick={() => change('edit')}>Edit unrelated text</button>
      <button onClick={() => change('deny')}>Revoke page access</button>
      <button onClick={() => change('restore')}>Restore access</button>
    </div>
    {comments.map((c, i) => <details key={i}><summary>Simulated comment #{i + 1}</summary><article className="draft">{c}</article></details>)}
    <footer><button onClick={() => change('reset')}><RefreshCw/>Reset preview</button></footer>
  </Dialog>
}
