type TextNode = { type: string; text?: string; content?: TextNode[] }
export function commentBody(text: string) {
  return { type: 'doc', version: 1, content: text.split('\n').map(line => {
    const start = line.indexOf('https://')
    const content = start < 0 ? [{ type: 'text', text: line }] : [
      { type: 'text', text: line.slice(0, start) },
      { type: 'text', text: line.slice(start), marks: [{ type: 'link', attrs: { href: line.slice(start) } }] },
    ]
    return { type: 'paragraph', content }
  }) }
}

export function commentText(doc: TextNode) {
  return doc?.content?.map(p => p.content?.map(node => node.text).join('')).join('\n')
}
