import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  AlertTriangle, ArrowRight, BookOpen, Bookmark, CheckCircle2, ChevronRight,
  CircleDashed, CircleHelp, Clock3, CloudOff, ExternalLink, FlaskConical, FolderKanban,
  History, Link2, ListFilter, LoaderCircle, Plus, RefreshCw, ScanLine, Sparkles, GitCompareArrows,
} from 'lucide-react'
import { client } from '@client'
import { labels, type Board, type Draft, type Finding, type Status } from '../src/model'
import { Dialog, Guide, LinkForm, Review, SetupStatus, Simulation } from './dialogs'
import { Impact } from './Impact'
import { Analyst, ForecastResult, HistoryDialog, Readiness } from './ReviewTools'
import { GettingStarted, SampleWorkspace } from './Onboarding'
import { ReleaseReport, useWatch } from './Release'
import './style.css'
import './extensions.css'

const icons = { conflict: AlertTriangle, pass: CheckCircle2, review: CircleHelp, unrelated: CircleDashed, unavailable: CloudOff }
const short = { conflict: 'Conflict', pass: 'Matches rule', review: 'Needs review', unrelated: 'No match', unavailable: 'Unavailable' }
const filters: [string, string][] = [['all','All issues'], ['conflict','Conflicts'], ['review','Needs review'], ['pass','Matches rule'], ['unchecked','Unchecked'], ['unrelated','No match'], ['unavailable','Unavailable']]
const PAGE_SIZE = 5
const time = (value: string) => new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

function Badge({ item }: { item: Finding }) {
  const Icon = icons[item.status]
  return <span className={'badge ' + item.status} title={labels[item.status]}><Icon/>{item.resolved ? 'Resolved' : short[item.status]}</span>
}
function Stats({ board, filter, filterBy, busy }: { board: Board; filter: string; filterBy: (key: string) => void; busy: boolean }) {
  const count = (status: Status) => board.items.filter(i => i.status === status).length
  return <div className="stats">
    {[
      { name: 'Linked issues', n: board.total, Icon: Link2, color: 'link' },
      { name: 'Conflicts', n: count('conflict'), Icon: AlertTriangle, color: 'conflict' },
      { name: 'Needs review', n: count('review'), Icon: CircleHelp, color: 'review' },
      { name: 'Matches rule', n: count('pass'), Icon: CheckCircle2, color: 'pass' },
    ].map(({ name, n, Icon, color }) => {
      const key = color === 'link' ? 'all' : color
      return <button className="stat" key={name} aria-pressed={filter === key} disabled={busy}
        onClick={() => filterBy(filter === key ? 'all' : key)}>
        <span className={'tile ' + color}><Icon/></span><span><span>{name}</span><strong>{n}</strong></span>
      </button>
    })}
  </div>
}

function Evidence({ item: f, manage, review, demo, busy, stale, rovo, explain, scan, simulate, history }: {
  history: () => void
  simulate: () => void
  item: Finding; manage: () => void; review: () => void; demo: () => void
  busy: boolean; stale: boolean; rovo?: boolean; explain: () => void; scan: () => void
}) {
  const Icon = icons[f.status]
  const limit = f.limitHours
  const plan = f.planHours
  const max = Math.max(limit ?? 0, plan ?? 0, 1)
  const bars = [
    { icon: BookOpen, product: 'Confluence', hint: 'Approved maximum', href: f.pageUrl, n: limit,
      value: limit !== undefined ? f.rule!.cells.slice(5).join(' ') : 'Unverified', ref: 'v' + f.version },
    { icon: Bookmark, product: 'Jira', hint: 'Planned duration', href: f.issueUrl, n: plan,
      value: plan !== undefined ? f.fact!.cells.slice(3).join(' ') : f.status === 'unrelated' ? 'Unrelated' : 'Unknown', ref: f.key },
  ]
  if (f.allowedRegions) {
    bars[0].hint = 'Approved regions'
    bars[0].value = f.allowedRegions.join(', ')
    bars[1].hint = 'Planned region'
    bars[1].value = f.plannedRegion ?? (f.status === 'unrelated' ? 'Unrelated' : 'Unknown')
  }
  const title = f.rule && !f.rule.malformed ? f.rule.cells.slice(2, 4).join(' ').replaceAll('_', ' ') : 'Check details'
  return <section className="card evidence" aria-label="Decision evidence">
    <div className="between"><h2>Decision evidence</h2>
      {f.issueId && <button className="text muted" onClick={manage} disabled={busy}><Link2/>Manage link</button>}
    </div>
    <div className="row evidence-meta"><span>{f.decisionId ?? 'Source restricted'}</span><span className="dot"/>{f.key || 'Unknown issue'}</div>
    <div className="between subjectline"><h3 className="subject">{title}</h3>
      {f.limitHours !== undefined && <button className="text try-limit" disabled={busy || stale} onClick={simulate}>
        <GitCompareArrows/>Preview limit change</button>}
    </div>
    {f.status !== 'unavailable' && <div className="bars">{bars.map(({ icon: Source, product, href, n, hint, value, ref }, i) =>
      <div key={product} className={'bar ' + (i ? f.status : 'link')}>
        <div className="between">
          <div><button className="text source" title={i ? f.title : f.pageTitle}
            onClick={() => client.demo ? demo() : client.open(href!)}>
            <Source/>{product} <span>· {ref}</span>{!client.demo && <ExternalLink/>}</button><small>{hint}</small>
          </div><strong>{value}</strong>
        </div>
        {!f.allowedRegions && <div className="track"><div style={{ width: (n ?? 0) / max * 100 + '%' }}/></div>}
      </div>)}</div>}
    <div className={'verdict ' + f.status}>
      <Icon/><div><strong>{f.resolved ? 'Resolved on rescan' : labels[f.status]}</strong>
      <p>{f.reason}</p>{f.change && <p>{f.change}</p>}{f.priorConflict && !f.checked && <p>The previous conflict remains open.</p>}
      {f.monitoredSince && <p>First seen by the {client.demo ? 'simulated ' : ''}monitor on {new Date(f.monitoredSince).toLocaleString()}.</p>}</div>
    </div>
    {f.status !== 'unavailable' && <div className="sources">
    <button className="text muted history-link" onClick={history} disabled={stale || busy}><History/>Decision history</button>
    <details>
      <summary><ChevronRight/>Source rows</summary>
      {[f.rule, f.fact].map((r, i) => <div className="excerpt" key={i}>
        <strong>{i ? f.title : f.pageTitle}</strong>
        <small>{r?.heading || (i ? 'Jira' : 'Confluence')}</small>
        <code>{r?.excerpt || 'No unique row'}</code>
      </div>)}
      {f.checked > 0 && !f.allowedRegions && <small>Normalized to hours · {plan} planned / {limit} maximum</small>}
      <small>Jira updated {new Date(f.updated).toLocaleString()}</small>
      <small>{f.freshness === 'changed' ? 'Evidence changed since the previous scan' : 'Read at ' + time(f.scanned)}</small>
    </details></div>}
    <div className="actions">
      {f.status === 'conflict' && <button className="primary" disabled={stale || busy} onClick={review}>Review correction <ArrowRight/></button>}
      {f.status === 'unavailable' && <button onClick={scan} disabled={busy}><RefreshCw/>Retry scan</button>}
      {f.key && f.status !== 'unavailable' && <button className="rovo" disabled={!rovo || busy || stale} onClick={explain}><Sparkles/>Explain with Rovo</button>}
    </div>
    {!rovo && f.status !== 'unavailable' && <small className="rovo-hint">{client.demo ? 'Rovo requires a connected Atlassian site.' : rovo === undefined ? 'Checking Rovo availability…' : 'Rovo is unavailable here. You can still scan and review.'}</small>}
  </section>
}

function Monitor({ board, busy, change }: { board: Board; busy: boolean; change: (simulate: boolean) => void }) {
  const [open, expand] = useState(false)
  const state = board.monitoring
  if (!state || (!board.total && !state.enabled && !state.unavailable)) return null
  if (state.unavailable) return <p className="notice">Monitoring status unavailable. Scan again to retry.</p>
  const { enabled, lastRun, matched } = state
  const late = Date.parse(board.scanned) - (lastRun ? Date.parse(lastRun) : state.enabledAt ?? Date.now()) > 2 * 3600000
  const conflicts = board.items.filter(item => item.monitoredSince).length
  const status = !enabled ? 'Off' : !board.total ? 'Waiting for links' : !lastRun ?
    (late ? 'Waiting for a check of the current links' : 'Waiting for first check') :
    (late ? 'Overdue · ' : '') + new Date(lastRun).toLocaleString() + ' · ' + matched + ' of ' + board.total + ' findings match this scan' +
      (conflicts ? ' · ' + conflicts + (conflicts === 1 ? ' conflict' : ' conflicts') : '')
  return <section className="monitor">
    <button className="text" aria-expanded={open} disabled={busy} onClick={() => expand(!open)}>
      <ChevronRight/>Background monitoring</button>
    <span role="status">{client.demo && enabled ? 'Simulation · ' : ''}{status}</span>
    {open && <div className="monitor-settings">
      <p>Project admins can enable hourly checks of linked Jira issues and Confluence pages while the dashboard is closed.
        The app uses its own access and saves fingerprints and times. It never posts comments or edits sources.</p>
      <p>A match means the background check saw the same evidence and outcome, including conflicts. Changed rows or missing access can reduce this count.</p>
      {client.demo && <p>This preview uses fictional data. Simulate a check to see what the scheduled job would record.</p>}
      <div className="row">
        <button disabled={busy} onClick={() => change(false)}>{enabled ? 'Turn off monitoring' : 'Enable hourly checks'}</button>
        {client.demo && enabled && !!board.total && <button disabled={busy} onClick={() => change(true)}>Simulate hourly check</button>}
      </div>
    </div>}
  </section>
}

function App() {
  const [board, update] = useState<Board>()
  const [filter, setFilter] = useState('all')
  const [selected, select] = useState('')
  const [busy, setBusy] = useState(false)
  const [pending, setPending] = useState('')
  const [slow, setSlow] = useState(false)
  const [retryReport, setRetryReport] = useState(false)
  useEffect(() => {
    if (!busy) { setSlow(false); return }
    const timer = window.setTimeout(() => setSlow(true), 5000)
    return () => window.clearTimeout(timer)
  }, [busy])
  const [error, setError] = useState('')
  const [stale, setStale] = useState(false)
  const [rovo, enable] = useState<boolean>()
  const [modal, show] = useState('')
  const [preset, setPreset] = useState(0)
  function start(example = 0) { setPreset(example); show('start') }
  const [draft, setDraft] = useState<Draft>()
  const close = () => { show(''); setDraft(undefined) }
  function saved(next: Board) {
    update(next)
    setError('')
    setFilter('all')
    setStale(false)
    close()
  }
  async function run(job: () => Promise<void>, invalidate = false, task = 'Checking the latest evidence…') {
    setError('')
    setPending(task)
    setRetryReport(false)
    setBusy(true)
    try { await job() }
    catch (e) {
      setError(e instanceof Error ? e.message : 'Request failed. Please retry.')
      if (invalidate) setStale(true)
    } finally { setBusy(false); setPending('') }
  }
  function refresh(report = false, automatic = false) {
    close()
    void run(async () => {
      try {
        const next = await client.call({ op: 'scan' }) as Board
        update(next)
        setStale(false)
        if (report && next.total) show('report')
      }
      catch (error) { update(undefined); setRetryReport(report); throw error }
    }, true, report ? 'Refreshing sources for your report…' : automatic ? 'Source changed. Refreshing findings…' : 'Checking Jira and Confluence…')
  }
  function scan() { watch.clear(); refresh() }
  const watch = useWatch(board, !!modal || stale || busy, () => refresh(false, true), () => {
    update(undefined)
    setError('Automatic check failed. Retry to verify access and refresh your results.')
  })
  useEffect(() => {
    scan()
    client.theme?.().catch(() => { /* The base palette works outside a themed host. */ })
    client.rovo().then(enable).catch(() => enable(false))
  }, [])
  const items = board?.items.filter(i => filter === 'all' || filter === i.status || (filter === 'unchecked' && !i.checked)) ?? []
  function filterBy(value: string) {
    setFilter(value)
    select('')
    if (window.innerWidth <= 900) requestAnimationFrame(() => document.querySelector('.findings')?.scrollIntoView({ block: 'nearest' }))
  }
  const item = items.find(i => i.id === selected) ?? items[0]
  const offset = Math.floor(Math.max(0, items.indexOf(item)) / PAGE_SIZE) * PAGE_SIZE
  const visible = items.slice(offset, offset + PAGE_SIZE)
  function goTo(index: number) {
    select(items[index].id)
    requestAnimationFrame(() => document.querySelector('.findings .issue')?.scrollIntoView({ block: 'nearest' }))
  }
  function review() {
    void run(async () => {
      const next = await client.call({ op: 'preview', fingerprint: item.fingerprint, issueId: item.issueId }) as Draft
      setDraft(next)
      show('review')
    }, true)
  }
  const panel = !!board?.issueKey
  const preview = () => show('demo')
  return <div className={panel ? 'app panel' : 'app'}>
    <header className="nav"><div className="container between">
      <div className="row identity"><div className="brand"><img src="./mark.svg" alt=""/>DecisionGuard</div>
      {board && <span className="project"><FolderKanban/><span className="project-name" title={board.project.name}>{board.project.name}</span> <span>{board.issueKey || board.project.key}</span></span>}</div>
      <div className="row">
        {client.demo && <button className="preview" onClick={preview} disabled={busy}><FlaskConical/>Local preview<span> · Fictional data</span></button>}
        <button className="text guide" aria-label="Setup guide" disabled={busy} onClick={() => show('guide')}><BookOpen/><span>Setup guide</span></button>
      </div>
    </div></header>
    <main className="container" aria-busy={busy}>
      <div className="between heading">
        <div><h1>{panel ? 'Decision check' : 'Decision checks'}</h1>
          {board?.total ? <p className="row"><Clock3/>{stale ? 'Previous scan' : 'Last scanned'} at {time(board.scanned)}
            {!stale && !panel && <small title="Checks on return and every 90 seconds while visible. Pauses during dialogs.">Live refresh on</small>}</p> :
            <p>Compare Jira plans with approved Confluence decisions.</p>}
        </div>
        <div className="row">
          {!!board?.total && !panel && <button onClick={() => show('link')} disabled={busy}><Plus/>Link issue</button>}
          {board && <button className={board.total ? 'primary' : ''} disabled={busy} onClick={scan}>{busy ? <LoaderCircle className="spin"/> : <ScanLine/>}{busy ? 'Checking…' : panel ? 'Scan issue' : 'Scan issues'}</button>}
        </div>
      </div>
      {error && <div role="alert" className="error between recovery"><div>
        <strong>{board ? 'Review paused' : retryReport ? 'Could not refresh your report' : 'Could not load the latest results'}</strong>
        <p>{error}</p>
      </div><button disabled={busy} onClick={() => retryReport ? refresh(true) : scan()}>
        <RefreshCw/>{retryReport ? 'Retry report' : 'Retry scan'}</button></div>}
      {busy && board && <div role="status" className="progress-note">{pending}
        {slow && <span>Still waiting for the source checks. Your previous results remain visible.</span>}
      </div>}
      {board?.linkNotice && <div role="alert" className="notice">{board.linkNotice}</div>}
      {board && !busy && !stale && watch.notice && <div role="status" className="notice between">
        <span>{watch.notice} Results refreshed.</span><button className="text" onClick={watch.clear}>Dismiss</button></div>}
      {stale && board && <div role="status" className="notice between"><span>Previous results may be out of date. Rescan before acting.</span><button onClick={scan} disabled={busy}>Rescan</button></div>}
      {!board && busy && <div role="status" className="loading">{slow ? 'Still waiting for Jira and Confluence. You can leave this page open.' : pending}<i/><i/><i/></div>}
      {board && !panel && !stale && <Monitor board={board} busy={busy} change={simulate => {
        watch.clear()
        void run(async () => {
          if (simulate) await client.demo!.simulateMonitor()
          const next = await client.call(simulate ? { op:'scan' } : { op:'monitoring', enabled:!board.monitoring?.enabled })
          update(next as Board)
        }, true, simulate ? 'Simulating an hourly check…' : 'Updating background monitoring…')
      }}/>}
      {board && !board.total && <section className="card empty">
        <img src="./connect.svg" alt="" width="190" height="88"/><h2>Link your first decision</h2>
        <SetupStatus board={board} rovo={rovo}/>
        <p>Connect Confluence on this Jira site. Add a decision table to a published page and an Implementation facts table to your Jira description.</p>
        <div className="row"><button className="primary" onClick={() => start()}>Start guided setup<ArrowRight/></button>
          <button onClick={() => show('sample')}><FlaskConical/>Explore sample workspace</button>
          <button className="text" onClick={() => show('link')}><Link2/>Connect existing records</button></div>
      </section>}
      {board && board.total > 0 && <>
        {!panel && <>
          {!stale && <Readiness board={board} busy={busy} filterBy={filterBy} report={() => { watch.clear(); refresh(true) }}/>}
          {!stale && board.forecast && <ForecastResult key={board.scanned} board={board} busy={busy}
            clear={() => run(async () => saved(await client.call({ op: 'clearForecast' }) as Board), true)}/>}
          <Stats board={board} filter={filter} filterBy={filterBy} busy={busy}/>
        </>}
        {board.truncated > 0 && <p className="notice">{board.truncated} links exceeded the scan limit. Results are partial.</p>}
        <div className="workspace">
          {!panel && <section className="card findings">
            <div className="between list-head"><h2>Findings</h2>
              <label className="filter"><ListFilter/><select disabled={busy} aria-label="Filter findings" value={filter} onChange={e => filterBy(e.target.value)}>
                {filters.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
              </select></label>
            </div>
            <div className="columns"><span>Jira issue</span><span>Decision</span><span>Result</span><span/></div>
            {visible.map(i => <button className="issue" key={i.id} disabled={busy} aria-pressed={item === i} onClick={() => {
              select(i.id)
              if (window.innerWidth <= 900) requestAnimationFrame(() => document.querySelector('.evidence')?.scrollIntoView({ block: 'nearest' }))
            }}>
              <span className="issue-title"><span className="key"><Bookmark/>{i.key || 'Restricted'}</span>{i.title}</span>
              <span className="decision">{i.decisionId || '—'}</span>
              <Badge item={i}/><ChevronRight/>
            </button>)}
            {items.length > PAGE_SIZE && <nav className="pager between" aria-label="Findings pages">
              <button disabled={busy || !offset} onClick={() => goTo(offset - PAGE_SIZE)}>Previous</button>
              <span aria-live="polite">{offset+1}–{offset+visible.length} of {items.length}</span>
              <button disabled={busy || offset+PAGE_SIZE >= items.length} onClick={() => goTo(offset + PAGE_SIZE)}>Next</button>
            </nav>}
            {!items.length && <div className="empty">No results in this filter.<button onClick={() => filterBy('all')}>Show all</button></div>}
            {filter !== 'all' && !!items.length && <div className="between filter-note"><small>{items.length} of {board.total} linked issues</small>
              <button className="text" onClick={() => filterBy('all')}>Clear filter</button></div>}
          </section>}
          {item && <Evidence key={item.id} item={item} manage={() => show('manage')} review={review} busy={busy}
            simulate={() => show('impact')}
            stale={stale} rovo={rovo} demo={preview} scan={scan}
            history={() => show('history')} explain={() => show('analyst')}/>}
        </div>
        <div className="between statusline" role="status">
          <span>{board.unchecked ? 'Unchecked issues need review, lack access, or have no matching rule.' : 'Checks cover documented plans only.'}</span>
          {client.demo && item && <button className="text" disabled={busy} onClick={preview}>Edit demo sources <ArrowRight/></button>}
        </div>
      </>}
    </main>
    {modal === 'guide' && <Dialog title="Setup guide" close={close}>
      <div className="row start-actions"><button onClick={() => start()}>Start guided setup</button>
        <button onClick={() => show('sample')}><FlaskConical/>Explore sample workspace</button></div>
      <Guide board={board} rovo={rovo}/></Dialog>}
    {modal === 'start' && <GettingStarted initial={preset} close={close} link={() => show('link')}/>}
    {modal === 'sample' && <SampleWorkspace close={close} start={start}/>}
    {modal === 'report' && board && <ReleaseReport board={board} close={close} rovo={!!rovo}/>}
    {modal === 'history' && item && <HistoryDialog item={item} close={close}/>}
    {modal === 'analyst' && item && <Analyst item={item} panel={panel} close={close} impact={() => show('impact')}/>}
    {modal === 'impact' && board && item && <Impact saved={saved} rovo={!!rovo} board={board} item={item} close={close} inspect={key => {
      select(board.items.find(f => f.key === key)!.id); setFilter('all'); close()
    }}/>}
    {modal === 'demo' && <Simulation item={item} close={close} change={value => {
      client.demo!.mutate(value, item?.key ?? '')
      if (value === 'reset') { select(''); scan() }
      else { close(); setStale(true) }
    }}/>}
    {board && ['link','manage'].includes(modal) && <LinkForm board={board} item={modal === 'manage' ? item : undefined} close={close}
      unconfirmed={() => {
        close()
        update(undefined)
        setError('The link edit may have succeeded. Retry the scan to verify the current links before editing.')
      }}
      saved={next => { select(next.items.find(i => i.status === 'conflict')?.id ?? next.items[0]?.id ?? ''); saved(next) }}/>}
    {modal === 'review' && draft && item && <Review draft={draft} item={item} scan={scan} close={close} stale={() => setStale(true)}/>}
  </div>
}
createRoot(document.getElementById('root')!).render(<App/>)
