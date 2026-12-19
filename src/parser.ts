import type { Row } from './model'
import { FACT, RULE } from './templates'

type Node = { type?: string; text?: string; content?: Node[]; attrs?: Record<string, unknown> }
export const token = /^[a-z0-9][\w.-]{0,63}$/i
const children = (node: Node) => Array.isArray(node.content) ? node.content : []
function literal(node: Node): string {
  if (node.type === 'text') return node.text ?? ''
  if (node.type === 'hardBreak') return '\n'
  if (!['paragraph', 'heading', 'tableCell', 'tableHeader'].includes(node.type ?? '')) return '\ufffd'
  return children(node).map(literal).join(node.type?.startsWith('table') ? '\n' : '')
}

export function rows(source: unknown, kind: 'jira' | 'confluence'): Row[] {
  let doc: Node
  try { doc = (typeof source === 'string' ? JSON.parse(source) : source) as Node }
  catch { return [] }
  if (!doc || doc.type !== 'doc') return []
  const header = kind === 'jira' ? FACT : RULE
  const result: Row[] = []
  let heading = ''
  for (const block of children(doc)) {
    if (block.type === 'heading') heading = literal(block).trim()
    if (block.type !== 'table' || (kind === 'jira' && heading.toLowerCase() !== 'implementation facts')) continue
    const [first, ...body] = children(block)
    if (!first) continue
    const names = children(first).map(cell => literal(cell).trim().toLowerCase())
    if (!names.includes('decisionid')) continue
    const exact = names.length === header.length && header.every((key, i) => key.toLowerCase() === names[i])
    for (const row of body) {
      const nodes = children(row)
      const raw = nodes.map(literal)
      const malformed = !exact || row.type !== 'tableRow' || raw.length !== header.length ||
        nodes.some(n => !['tableHeader', 'tableCell'].includes(n.type ?? '') ||
          Number(n.attrs?.colspan ?? 1) !== 1 || Number(n.attrs?.rowspan ?? 1) !== 1) ||
        raw.some(v => v.length > 100 || /[\r\n\ufffd]/.test(v))
      result.push({
        cells: raw.map(v => v.trim().slice(0, 101)),
        heading: heading.slice(0, 140),
        excerpt: raw.join(' | ').slice(0, 720),
        malformed,
      })
    }
  }
  return result
}

export function choices(doc: unknown) {
  return [...new Set(rows(doc, 'confluence').filter(r => !r.malformed && token.test(r.cells[0])).map(r => r.cells[0]))]
}
