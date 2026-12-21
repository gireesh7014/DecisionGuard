export function tableDoc(headers: string[], rows: string[][], heading = 'Implementation facts') {
  const text = (value: string) => value ? [{ type: 'text', text: value }] : []
  return {
    type: 'doc', version: 1,
    content: [
      { type: 'heading', attrs: { level: 2 }, content: text(heading) },
      { type: 'table', attrs: { layout: 'default' }, content: [headers, ...rows].map((cells, i) => ({
        type: 'tableRow', content: cells.map(value => ({
          type: i ? 'tableCell' : 'tableHeader', attrs: { colspan: 1, rowspan: 1 },
          content: [{ type: 'paragraph', content: text(value) }],
        })),
      })) },
    ],
  }
}
