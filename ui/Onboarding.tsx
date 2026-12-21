import { useEffect, useState } from 'react'
import { ArrowRight, BookOpen, Bookmark, ChevronRight } from 'lucide-react'
import { labels, type Comparison } from '../src/model'
import { FACT, RULE, sampleFact, sampleRule } from '../src/templates'
import { Dialog, Template } from './dialogs'
import { examples, checkExample } from './examples'

export function GettingStarted({ close, link, initial }: { close: () => void; link: () => void; initial: number }) {
  const [step, go] = useState(0)
  const [choice, choose] = useState(initial)
  const presets = [{ name: 'Export retention · 30-day limit', rule: sampleRule, fact: sampleFact() }, ...examples]
  const { rule, fact } = presets[choice]
  const steps = ['Publish a decision', 'Add implementation facts', 'Link and scan']
  return <Dialog title="Set up a decision check" close={close}>
    <ol className="steps" aria-label="Setup progress">{steps.map((label, i) =>
      <li key={label} aria-current={step === i ? 'step' : undefined} className={i <= step ? 'active' : ''}>{i + 1}. {label}</li>)}</ol>
    <section key={step} aria-live="polite">
      {step === 0 && <>
        <label>Example to copy<select value={choice} onChange={e => choose(Number(e.target.value))}>
          {presets.map(({ name }, i) => <option value={i} key={name}>{name}</option>)}</select></label>
        <p>Publish a page in Confluence on this site with the editable table below. Keep the full page address or numeric ID for linking.</p>
        <Template key={choice} name="Confluence decision" rows={[RULE, rule]}/>
      </>}
      {step === 1 && <>
        <p>Paste this heading and editable table into a Jira issue description. Save the issue and keep its key. Use the same decision ID as your page.</p>
        <Template name="Jira description" jira rows={[FACT, fact]}/>
      </>}
      {step === 2 && <>
        <h3>Connect your records</h3>
        <p>Enter the issue key and published page URL. Choose <strong>Find decisions</strong>, check the title and select <strong>{rule[0]}</strong> for this example.</p>
        <p><strong>Save and scan</strong> saves the link and compares the two rows. Only the link is created by DecisionGuard.</p>
      </>}
    </section>
    <footer>
      {step ? <button onClick={() => go(step - 1)}>Back</button> :
        <button className="text" onClick={link}>Use existing records</button>}
      <button className="primary" onClick={() => step < 2 ? go(step + 1) : link()}>
        {['Next to Jira', 'Review setup', 'Open link form'][step]}<ArrowRight/></button>
    </footer>
  </Dialog>
}

export function SampleWorkspace({ close, start }: { close: () => void; start: (choice: number) => void }) {
  const [index, select] = useState(0)
  const [results, set] = useState<Comparison[]>()
  const [error, fail] = useState(false)
  useEffect(() => { Promise.all(examples.map(checkExample)).then(set).catch(() => fail(true)) }, [])
  const selected = examples[index]
  const result = results?.[index]
  return <Dialog title="Sample workspace" close={close}>
    <p><strong>Read-only · Fictional records</strong><br/>Explore five independent examples. Your project and scan history stay unchanged.</p>
    {error ? <p role="alert">Could not load examples. Close and reopen the sample workspace.</p> :
      !result ? <p role="status">Checking example rows…</p> : <>
        <div className="examples">{examples.map(({ name }, i) =>
          <button key={name} aria-pressed={index === i} onClick={() => select(i)}>
            {name}<span className={'badge ' + results![i].status}>{results![i].status === 'pass' ? 'Matches rule' :
              results![i].status === 'conflict' ? 'Conflict' : 'Needs review'}</span><ChevronRight/>
          </button>)}</div>
        <div aria-live="polite" className="sample-evidence">
          <h3>{selected.name} · {selected.rule[0]}</h3>
          <div className="between"><span className="row"><BookOpen/>Approved</span><strong>{result.allowedRegions?.join(', ') ?? '≤ ' + selected.rule.slice(5).join(' ')}</strong></div>
          <div className="between"><span className="row"><Bookmark/>Planned</span><strong>{result.plannedRegion ?? (selected.fact[3] ? selected.fact.slice(3).join(' ') : 'Missing')}</strong></div>
          <div className={'verdict ' + result.status}><div><strong>{labels[result.status]}</strong><p>{result.reason}</p></div></div>
          <details key={index}><summary><ChevronRight/>Source rows</summary>
            <div className="excerpt">{result.rule?.excerpt}</div>
            <div className="excerpt">{result.fact?.excerpt}</div>
          </details>
        </div>
      </>}
    <footer><button onClick={close}>Close sample</button><button className="primary" onClick={() => start(index + 1)}>Set up this example<ArrowRight/></button></footer>
  </Dialog>
}
