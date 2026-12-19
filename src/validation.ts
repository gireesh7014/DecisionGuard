import { UserError } from './model'
export function numeric(value: unknown): string {
  if (typeof value !== 'string' || !/^[1-9]\d{0,19}$/.test(value)) throw new UserError('Choose a valid numeric record ID.')
  return value
}
export function issueKey(value: unknown) {
  if (typeof value !== 'string' || !/^[a-z][a-z0-9_]{0,49}-[1-9]\d{0,14}$/i.test(value.trim())) {
    throw new UserError('Enter a Jira key like EXP-101.')
  }
  return value.trim().toUpperCase()
}
export function pageId(input: string, origin: string) {
  if (typeof input === 'string' && /^\d+$/.test(input.trim())) return numeric(input.trim())
  try {
    const url = new URL(input)
    if (url.origin === origin && url.pathname.startsWith('/wiki/')) {
      const id = url.pathname.match(/\/pages\/(\d+)(?:\/|$)/)?.[1] ?? url.searchParams.get('pageId')
      if (id) return numeric(id)
    }
  } catch { /* use the same validation message for invalid URLs and IDs */ }
  throw new UserError('Paste the full page URL from this site or the numeric Confluence page ID.')
}
