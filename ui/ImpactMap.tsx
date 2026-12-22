import { ArrowRight, GitBranch } from 'lucide-react'
import type { Projection } from '../src/impact'
import type { Board } from '../src/model'

export function ImpactMap({ board, result, inspect, busy = false }: {
  board: Board; result: Projection; inspect: (key: string) => void; busy?: boolean
}) {
  const excluded = board.items.filter(f => !result.comparisons.some(row => row.key === f.key))
  return <section className="impact-map" aria-label="Decision impact map">
    <div className="map-root"><GitBranch/>{result.decisionId} · Proposed {result.proposed}</div>
    <div className="branches">
      {result.comparisons.map(row => <button key={row.key} disabled={busy} className="impact-row" onClick={() => inspect(row.key)}>
        <span>{row.key}</span><span>{row.planned}</span>
        <span className={'badge ' + (row.after ? 'conflict' : 'pass')}>{row.effect}</span><ArrowRight/>
      </button>)}
      {excluded.map(f => f.status === 'unavailable' ?
        <div className="map-hidden" key={f.id}>Source unavailable · Excluded</div> :
        <button className="impact-row" key={f.id} disabled={busy} onClick={() => inspect(f.key)}>
          <span>{f.key}</span><span>Excluded</span>
          <span className={'badge ' + (f.status === 'review' ? 'review' : 'unrelated')}>
            {f.status === 'review' ? 'Needs review' : f.status === 'unrelated' ? 'No match' : 'Other rule'}
          </span><ArrowRight/>
        </button>)}
    </div>
    {!!board.truncated && <small>{board.truncated} additional links outside the scan limit.</small>}
  </section>
}
