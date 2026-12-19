import type { Comparison, Issue, Page, Row, Status } from './model'
import { rows, token } from './parser'

export async function hash(value: unknown) {
  const bytes = new TextEncoder().encode(JSON.stringify(value))
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('')
}

function hours(value: string, unit: string) {
  if (!/^(0|[1-9]\d{0,8})(\.\d{1,3})?$/.test(value)) return undefined
  const multiplier = ({ hour: 1, hours: 1, day: 24, days: 24 } as Record<string, number>)[unit.toLowerCase()]
  // Work in thousandths to keep equivalent decimal durations on the same boundary.
  if (typeof multiplier === 'number') return Math.round(Number(value) * 1000) * multiplier / 1000
}

export async function compare(issue: Issue, page: Page, decisionId: string): Promise<Comparison> {
  const pick = (r: Row) => r.cells[0] === decisionId || !r.cells[0] || r.malformed
  const rules = rows(page.doc, 'confluence').filter(pick)
  const facts = rows(issue.doc, 'jira').filter(pick)
  const [ruleHash, factHash] = await Promise.all([rules, facts].map(group =>
    hash(group.map(r => [r.cells, r.malformed]))))
  const rule = rules.length === 1 ? rules[0] : undefined
  const fact = facts.length === 1 ? facts[0] : undefined
  const check = [decisionId, rule?.cells[2], rule?.cells[3]].join('/')
  function finish(status: Status, reason: string, limitHours?: number, planHours?: number): Comparison {
    const checked = Number(status === 'conflict' || status === 'pass')
    return { status, reason, rule, fact, checked, unchecked: 1 - checked, check, ruleHash, factHash, limitHours, planHours }
  }
  if (!rule || rule.malformed || !rule.cells[0]) return finish('review', rules.length > 1
    ? 'Multiple or ambiguous decision rows. Keep one approved rule per ID.'
    : 'Add one complete decision row using the Confluence template.')
  const [, status, subject, attribute, operator, maximum, unit] = rule.cells
  if (status.toLowerCase() !== 'approved') return finish('review', 'This decision is not approved.')
  if (!token.test(subject) || !token.test(attribute)) return finish('review', 'Give the decision one unambiguous subject and attribute.')
  const limit = hours(maximum, unit)
  if (operator !== '<=' || limit === undefined) return finish('review', 'Use a numeric maximum (<=) in hours or days.')
  if (!fact || fact.malformed || !fact.cells[0]) return finish('review', facts.length > 1
    ? 'Multiple or ambiguous implementation rows. Keep one fact per decision ID.'
    : 'Add an Implementation facts heading and a complete matching Jira table.', limit)
  const [, plannedSubject, plannedAttribute, value, plannedUnit] = fact.cells
  if (!token.test(plannedSubject) || !token.test(plannedAttribute)) return finish('review', 'Specify one subject and attribute in Jira.', limit)
  if (subject !== plannedSubject || attribute !== plannedAttribute) {
    return finish('unrelated', 'The Jira subject or attribute differs from the decision. No comparison applies.', limit)
  }
  const plan = hours(value, plannedUnit)
  if (plan === undefined) return finish('review', 'Enter a single planned duration in hours or days.', limit)
  const delta = Math.round((plan - limit) * 1000) / 1000
  const excess = delta % 24 === 0 ? `${delta / 24} days` : `${delta} hours`
  return plan > limit
    ? finish('conflict', `The Jira plan exceeds the approved maximum by ${excess}.`, limit, plan)
    : finish('pass', `The planned ${value} ${plannedUnit} is within the approved maximum of ${maximum} ${unit}.`, limit, plan)
}
