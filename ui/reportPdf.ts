import { PDFDocument, StandardFonts, rgb, type PDFFont } from 'pdf-lib'
import type { Board } from '../src/model'
import { briefing } from '../src/briefing'

const ink = rgb(.09,.14,.25), muted = rgb(.29,.36,.45), brand = rgb(.22,.23,.72)
const alert = rgb(.68,.14,.12), divider = rgb(.84,.87,.93)
const width = 595, height = 842, margin = 38, column = width - 2 * margin

// Source URLs may be a single long token. Break by measured glyph width without clipping it.
function wrap(text: string, font: PDFFont, size: number) {
  const lines: string[] = []
  let line = ''
  for (const token of text.split(/(\s+)/)) {
    if (font.widthOfTextAtSize(line + token, size) > column && line.trim()) {
      lines.push(line.trim())
      line = ''
    }
    for (const char of token) {
      if (font.widthOfTextAtSize(line + char, size) > column) {
        lines.push(line)
        line = ''
      }
      line += char
    }
  }
  if (line.trim()) lines.push(line.trim())
  return lines
}

export async function reportPdf(board: Board) {
  const doc = await PDFDocument.create()
  doc.setTitle('DecisionGuard release review · ' + board.project.key)
  doc.setCreator('DecisionGuard')
  doc.setCreationDate(new Date(board.scanned))
  const regular = await doc.embedFont(StandardFonts.Helvetica)
  const bold = await doc.embedFont(StandardFonts.HelveticaBold)
  const summary = briefing(board)
  const newPage = () => {
    const page = doc.addPage([width,height])
    page.drawRectangle({x:0,y:height-7,width,height:7,color:brand})
    page.drawText('DecisionGuard   /   ' + board.project.key, {x:margin,y:height-42,size:12,font:bold,color:brand})
    page.drawText('Release review', {x:margin,y:height-76,size:23,font:bold,color:ink})
    page.drawText('Scanned ' + board.scanned.replace('T',' ').replace(/\.\d+Z$/, ' UTC'), {x:margin,y:height-95,size:10,font:regular,color:muted})
    page.drawText('Snapshot of linked plans only. Share with authorized reviewers.', {x:margin,y:26,font:regular,size:9,color:muted})
    return page
  }
  let page = newPage(), y = height - 123
  function line(text: string, size = 11, font = regular, color = ink) {
    page.drawText(text, {x:margin, y, size, font, color})
    y -= size + 5
  }
  line(summary.disposition + '   /   ' + (summary.coverage === undefined ? 'No coverage' : summary.coverage + '% coverage'), 14, bold, summary.conflicts ? alert : brand)
  line(board.total + ' linked   ·   ' + board.checked + ' checked   ·   ' + board.unchecked + ' unchecked   ·   ' +
    summary.conflicts + ' open conflicts   ·   ' + summary.resolved + ' resolved')
  if (board.truncated) line(board.truncated + ' links outside the scan limit', 10, bold, alert)
  line(summary.scope, 10, regular, muted)
  y -= 7
  for (const row of summary.rows) {
    const header = [row.key, row.decision, row.version && 'v' + row.version, row.outcome].filter(Boolean).join('   /   ')
    const headings = wrap(header, bold, 12)
    const body = [row.evidence, row.next].flatMap(s => s ? wrap(s, regular, 10) : [])
    const links = [row.issueUrl,row.pageUrl].flatMap(s => s ? wrap(s, regular, 9) : [])
    const rowsHeight = 30 + headings.length * 17 + body.length * 15 + links.length * 14
    if (y - rowsHeight < 42) { page = newPage(); y = height - 120 }
    page.drawLine({start:{x:margin,y}, end:{x:width-margin,y}, color:divider, thickness:1})
    y -= 20
    for (const heading of headings) line(heading, 12, bold, row.outcome === 'Conflict' ? alert : ink)
    for (const detail of body) line(detail, 10)
    for (const url of links) line(url, 9, regular, brand)
    y -= 10
  }
  doc.getPages().forEach((sheet,i) => sheet.drawText((i+1) + ' / ' + doc.getPageCount(),
    {x:width-72,y:26,font:bold,size:9,color:muted}))
  return doc.save()
}
