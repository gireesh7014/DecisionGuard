import type { Board, Finding, Status } from './model'

const priority: Record<Status, number> = { conflict: 0, unavailable: 1, review: 2, unrelated: 3, pass: 4 }
const outcomes = { conflict: 'Conflict', unavailable: 'Source unavailable', review: 'Needs review', unrelated: 'No match', pass: 'Matches rule' }

function recommendation(f: Finding) {
  if (f.status === 'conflict') {
    const target = f.allowedRegions ? 'one approved region (' + f.allowedRegions.join(', ') + ')' :
      'at most ' + f.rule!.cells.slice(5).join(' ')
    return 'Update the Jira plan to ' + target + '. Align the implementation and rescan.'
  }
  if (f.status === 'review') return f.reason
  if (f.status === 'unrelated') return 'Check the linked decision, subject and attribute.'
  return 'No correction indicated for this check.'
}

// Shared by the read-only Rovo action and the human report. Never infer missing evidence.
export function briefing(board: Board) {
  const conflicts = board.items.filter(f => f.status === 'conflict').length
  const incomplete = board.unchecked > 0 || board.truncated > 0 || board.items.length !== board.total
  const disposition = !board.total ? 'No linked issues' : conflicts ? 'Action required' :
    incomplete ? 'Review required' : 'All linked checks passed'
  const rows = [...board.items].sort((a,b) => priority[a.status] - priority[b.status]).map(f => {
    if (f.status === 'unavailable') return { outcome: outcomes.unavailable, next: 'Check access to both sources and retry.' }
    return {
      key: f.key, decision: f.decisionId, version: f.version, issueUrl: f.issueUrl, pageUrl: f.pageUrl,
      outcome: f.resolved && f.status === 'pass' ? 'Resolved' : outcomes[f.status],
      evidence: f.checked ? f.fact!.cells.slice(3).join(' ') + ' vs ' +
        (f.allowedRegions ? 'allowed regions ' + f.allowedRegions.join(', ') : 'maximum ' + f.rule!.cells.slice(5).join(' ')) : undefined,
      next: recommendation(f),
    }
  })
  return { disposition, conflicts, resolved: rows.filter(r => r.outcome === 'Resolved').length,
    coverage: board.total ? Math.round(100 * board.checked / board.total) : undefined,
    scope: 'Only linked plans were checked. Verify the running system before release.', rows }
}

export function reportText(board: Board) {
  const summary = briefing(board)
  return [
    'DecisionGuard · Release review · ' + board.project.key,
    'Scanned ' + board.scanned, summary.disposition, summary.scope,
    board.total + ' linked · ' + board.checked + ' checked · ' + board.unchecked + ' unchecked' +
      (summary.coverage === undefined ? '' : ' · ' + summary.coverage + '% coverage'),
    summary.conflicts + (summary.conflicts === 1 ? ' conflict' : ' conflicts') + ' · ' + summary.resolved + ' resolved',
    ...(board.truncated ? [board.truncated + ' links outside the scan limit'] : []),
    ...summary.rows.map(r => ['','• ' + [r.key, r.decision, r.version && 'v' + r.version, r.outcome].filter(Boolean).join(' · '),
      r.evidence, r.next, r.issueUrl, r.pageUrl].filter(line => line !== undefined).join('\n')),
  ].join('\n')
}

export function changeNotice(before: Board, after: Board) {
  if (before.linkVersion !== after.linkVersion || before.total !== after.total) return 'Linked issues changed.'
  if (before.monitoring?.enabled !== after.monitoring?.enabled ||
    before.monitoring?.lastRun !== after.monitoring?.lastRun) return 'Background monitoring updated.'
  const changed: string[] = []
  for (const item of after.items) {
    const old = before.items.find(f => f.id === item.id || (item.issueId && f.issueId === item.issueId))
    if (!old || old.status === 'unavailable' || item.status === 'unavailable') {
      if (!old || old.status !== item.status) return 'Source availability changed.'
      continue
    }
    if (item.ruleHash !== old.ruleHash || item.factHash !== old.factHash || item.status !== old.status) {
      changed.push(item.key)
    }
  }
  if (changed.length) return 'Decision or plan changed for ' + changed.join(', ') + '.'
  if (after.items.some(f => {
    const old = before.items.find(o => o.id === f.id)
    return !old || f.version !== old.version || f.updated !== old.updated || f.title !== old.title
  })) return 'Source updated. The compared values are unchanged.'
  return ''
}
