import { hash, hours } from './compare'
import { projectLimit } from './impact'
import { UserError, type Board, type Finding } from './model'

export type ForecastInput = { issueId: string; maximum: string; unit: string; reference: string }
export type Forecast = {
  state: 'pending' | 'verified' | 'changed'
  message: string
  details?: {
    saved: string; anchor: string; decision: string; proposed: string; current: string
    predicted: string[]; newlyAffected: string[]; checked: number; excluded: number; actual?: string[]
  }
}
export type Snapshot = {
  scope: string; plans: string; rule: string; version: number; maximumHours: number
  details: NonNullable<Forecast['details']>
}

const sorted = (board: Board) => [...board.items].sort((a, b) => a.id.localeCompare(b.id))
const complete = (board: Board) => !board.issueKey && !board.truncated &&
  board.items.length === board.total && board.items.every(i => i.status !== 'unavailable')

// The server regenerates the entire proposal from a fresh read before storing anything.
export function forecastReference(board: Board, issueId: string, maximum: string, unit: string) {
  return hash([board.linkVersion, board.total, issueId, maximum, unit,
    sorted(board).map(i => [i.id, i.version, i.fingerprint, i.status])])
}

function scope(board: Board) {
  return hash([board.linkVersion, sorted(board).map(i => [i.id, i.key, i.checked])])
}
export async function sameScope(board: Board, snapshot: Snapshot) {
  return complete(board) && snapshot.scope === await scope(board)
}
function plans(board: Board, anchor: Finding) {
  return hash(sorted(board).map(i => [i.factHash,
    i.pageId === anchor.pageId && i.check === anchor.check ? null : i.ruleHash]))
}

export async function makeForecast(board: Board, input: ForecastInput): Promise<Snapshot> {
  const { issueId, maximum, unit, reference } = input
  const item = board.items.find(i => i.issueId === issueId)
  if (!complete(board) || !item || !item.version || !item.decisionId) {
    throw new UserError('Use a complete project scan with access to every linked source.')
  }
  if (!['days', 'hours'].includes(unit) || typeof maximum !== 'string' || maximum.length > 13 ||
      reference !== await forecastReference(board, issueId, maximum, unit)) {
    throw new UserError('The scan or proposal changed. Rescan before saving a forecast.')
  }
  const result = projectLimit(board, item, maximum, unit)
  const maximumHours = hours(maximum, unit)
  if (!result.checked || maximumHours === undefined || maximumHours === item.limitHours) {
    throw new UserError('Choose a different maximum with at least one comparable issue.')
  }
  return {
    scope: await scope(board), plans: await plans(board, item), rule: item.ruleHash,
    version: item.version, maximumHours,
    details: {
      saved: new Date().toISOString(), anchor: item.key, decision: item.decisionId,
      proposed: result.proposed, current: result.current, checked: result.checked, excluded: result.excluded,
      predicted: result.comparisons.filter(c => c.after).map(c => c.key).sort(),
      newlyAffected: result.newlyAffected,
    },
  }
}

export async function verifyForecast(board: Board, snapshot: Snapshot): Promise<Forecast> {
  const changed = (message: string): Forecast => ({ state: 'changed', message })
  if (!await sameScope(board, snapshot)) {
    return changed('Access, links or comparable issues changed. Restore the original scope or save a new forecast.')
  }
  const item = board.items.find(i => i.key === snapshot.details.anchor)
  if (!item || !item.version || snapshot.plans !== await plans(board, item)) {
    return changed('A Jira plan or another decision changed. Save a new forecast from this scan.')
  }
  const { details } = snapshot
  if (snapshot.rule === item.ruleHash) {
    return { state: 'pending', details, message: 'Rescan after the proposed maximum is published in Confluence.' }
  }
  if (item.version <= snapshot.version || item.limitHours !== snapshot.maximumHours) {
    return changed('The published rule differs from the forecast. Check the decision and preview it again.')
  }
  const actual = board.items.filter(i => i.pageId === item.pageId && i.check === item.check &&
    i.ruleHash === item.ruleHash && i.status === 'conflict').map(i => i.key).sort()
  if (actual.length !== details.predicted.length || actual.some((key, i) => key !== details.predicted[i])) {
    return changed('The conflicting issues differ from the prediction. Review the current findings.')
  }
  return { state: 'verified', details: { ...details, actual },
    message: 'Every compared issue matched its prediction on this scan.' }
}
