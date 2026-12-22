import { useEffect, useState } from 'react'
import { ArrowRight, BookOpen, Bookmark, ChevronRight } from 'lucide-react'
import { labels, type Comparison } from '../src/model'
import { FACT, RULE, sampleFact, sampleRule } from '../src/templates'
import { Dialog, Template } from './dialogs'
import { examples, checkExample } from './examples'
import { hours, allowedList, regionCode } from '../src/compare'
import { token } from '../src/parser'
import { Playground } from './Playground'

export function GettingStarted({ close, link, initial }: { close: () => void; link: () => void; initial: number }) {
  const [step, go] = useState(0)
  const [choice, choose] = useState(initial)
  const presets = [{ name: 'Export retention · 30-day limit', rule: sampleRule, fact: sampleFact() }, ...examples]
  const [custom, edit] = useState<string[]>()
  const [plan, setPlan] = useState('')
  const [unit, setUnit] = useState('days')
  const rule = custom ? custom.map(v => v.trim()) : presets[choice].rule
  const region = rule[6] === 'region'
  const fact = custom ? [rule[0], rule[2], rule[3], plan.trim(), region ? 'region' : unit] : presets[choice].fact
  function field(i: number, label: string, invalid: boolean, hint: string) {
    return <label>{label}<input aria-label={label} aria-describedby={invalid ? 'hint-' + i : undefined}
      value={custom![i]} maxLength={i === 5 ? 100 : 64} aria-invalid={invalid}
      onChange={e => edit(custom!.map((v,j) => j === i ? e.target.value : v))}/>
      {invalid && <small id={'hint-' + i} className="field-error">{hint}</small>}</label>
  }
  const badName = (i: number) => !token.test(rule[i]) || (i === 3 && !region && rule[3] === 'storage_region')
  const badLimit = region ? !allowedList(rule[5]) : hours(rule[5], rule[6]) === undefined
  const badPlan = region ? !regionCode.test(fact[3]) : hours(fact[3], fact[4]) === undefined
  const invalid = !!custom && (step === 0 ? [0,2,3].some(badName) || badLimit : badPlan)
  const identifier = 'Start with a letter or number. Use letters, numbers, dots, underscores or hyphens.'
  const duration = 'Enter a nonnegative number with up to three decimal places.'
  function units(value: string, change: (next: string) => void) {
    return <label>Unit<select value={value} onChange={e => change(e.target.value)}>
      <option value="days">Days</option><option value="hours">Hours</option></select></label>
  }
  const steps = ['Publish a decision', 'Add implementation facts', 'Link and scan']
  return <Dialog title="Set up a decision check" close={close}>
    <ol className="steps" aria-label="Setup progress">{steps.map((label, i) =>
      <li key={label} aria-current={step === i ? 'step' : undefined} className={i <= step ? 'active' : ''}>{i + 1}. {label}</li>)}</ol>
    <section key={step} aria-live="polite">
      {step === 0 && <>
        <label>Example to copy<select value={choice} onChange={e => { choose(Number(e.target.value)); edit(undefined) }}>
          {presets.map(({ name }, i) => <option value={i} key={name}>{name}</option>)}</select></label>
        {!custom ? <button className="text customize" onClick={() => { edit([...rule]); setUnit(fact[4]); setPlan(fact[3]) }}>Customize tables</button> :
          <div className="builder">
            {field(0, 'Decision ID', badName(0), identifier)}
            {field(2, 'Subject', badName(2), identifier)}
            <label>Rule type<select value={region ? 'region' : 'duration'} onChange={e => {
              const isRegion = e.target.value === 'region'
              edit([...custom.slice(0,3), ...(isRegion ? ['storage_region','in','eu-west-1','region'] : ['retention','<=','30','days'])])
              setPlan(isRegion ? 'eu-west-1' : '30'); setUnit('days')
            }}><option value="duration">Maximum duration</option><option value="region">Allowed regions</option></select></label>
            {!region && field(3, 'Attribute', badName(3), rule[3] === 'storage_region' ? 'Choose Allowed regions for storage_region.' : identifier)}
            {field(5, region ? 'Allowed regions' : 'Maximum allowed', badLimit, region ? 'Use unique region codes separated by commas.' : duration)}
            {!region && units(rule[6], v => edit([...custom.slice(0,6),v]))}
          </div>}
        {!invalid && <><p>Only publish approved decisions. Paste the table in Confluence and keep the full page URL or numeric ID.</p>
        <Template key={JSON.stringify(rule)} name="Confluence decision" rows={[RULE, rule]}/></>}
      </>}
      {step === 1 && <>
        {custom && <div className="builder"><label>{region ? 'Planned region' : 'Planned value'}
          <input aria-label={region ? 'Planned region' : 'Planned value'} aria-describedby={badPlan ? 'hint-plan' : undefined}
            maxLength={100} value={plan} aria-invalid={badPlan} onChange={e => setPlan(e.target.value)}/>
          {badPlan && <small id="hint-plan" className="field-error">{region ? 'Enter a single region code.' : duration}</small>}</label>
          {!region && units(unit, setUnit)}</div>}
        {!invalid && <><p>Paste this heading and editable table into a Jira issue description. Save the issue and keep its key.</p>
        <Template key={JSON.stringify(fact)} name="Jira description" jira rows={[FACT, fact]}/></>}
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
      <button className="primary" disabled={invalid} onClick={() => step < 2 ? go(step + 1) : link()}>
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
    <p><strong>Fictional records</strong> · Try changes here without affecting your project or scan history.</p>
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
          <Playground key={'play-' + index} example={selected}/>
          <details key={index}><summary><ChevronRight/>Original source rows</summary>
            <div className="excerpt">{result.rule?.excerpt}</div>
            <div className="excerpt">{result.fact?.excerpt}</div>
          </details>
        </div>
      </>}
    <footer><button onClick={close}>Close sample</button><button className="primary" onClick={() => start(index + 1)}>Set up this example<ArrowRight/></button></footer>
  </Dialog>
}
