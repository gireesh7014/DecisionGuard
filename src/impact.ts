import { hash, hours } from './compare'
import { UserError, type Board, type Finding } from './model'

// A projection on the caller's authorized scan. Never write to scan history or a source.
export function projectLimit(board: Board, selected: Finding, value: string, unit: string) {
  if (!selected.pageId || selected.limitHours === undefined || !selected.rule || !selected.decisionId) {
    throw new UserError('Select a linked issue with one approved maximum duration.')
  }
  const proposed = typeof value === 'string' && typeof unit === 'string' ? hours(value.trim(), unit.trim()) : undefined
  if (proposed === undefined) throw new UserError('Enter a nonnegative duration in hours or days, with up to three decimal places.')
  const matching = board.items.filter(f => f.pageId === selected.pageId && f.decisionId === selected.decisionId &&
    f.ruleHash === selected.ruleHash && f.check === selected.check)
  const comparisons = matching.flatMap(f => {
    if (!f.checked || f.planHours === undefined || !f.fact) return []
    const before = f.status === 'conflict'
    const after = f.planHours > proposed
    const effect = before ? after ? 'Still exceeds' : 'Would meet' : after ? 'New conflict' : 'Still within'
    return [{ key: f.key, issueUrl: f.issueUrl, planned: f.fact.cells.slice(3).join(' '), before, after, effect }]
  })
  return {
    hypothetical: true, decisionId: selected.decisionId, pageUrl: selected.pageUrl, version: selected.version,
    current: selected.rule.cells.slice(5).join(' '), proposed: value.trim() + ' ' + unit.trim(),
    scanned: board.scanned, checked: comparisons.length, excluded: board.total - comparisons.length,
    before: comparisons.filter(i => i.before).length, after: comparisons.filter(i => i.after).length,
    newlyAffected: comparisons.filter(i => i.after && !i.before).map(i => i.key),
    continuing: comparisons.filter(i => i.before && i.after).map(i => i.key),
    wouldMeet: comparisons.filter(i => i.before && !i.after).map(i => i.key),
    comparisons,
  }
}

export type Projection = ReturnType<typeof projectLimit>

// Compare the evidence, not invocation times or UI sort order. Never send saved excerpts in the prompt.
export function projectionReference(result: Projection) {
  return hash([result.pageUrl, result.version, result.decisionId, result.current, result.excluded,
    result.comparisons.map(row => [row.key, row.planned, row.effect]).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)])
}

// A short comparison label for chat, never an authorization or write token.
export function previewId(reference: string) {
  return reference.slice(0, 20)
}
