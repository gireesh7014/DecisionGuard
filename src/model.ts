import type { Projection } from './impact'
import type { Forecast, ForecastInput } from './forecast'
export const LIMIT = 20
export const LINK_BATCH = 10
export const READ_CONCURRENCY = 4
export const labels = {
  conflict: 'Conflict found',
  pass: 'No conflict found in supported checks',
  review: 'Needs review',
  unavailable: 'Source unavailable',
  unrelated: 'No matching checks',
}
export type Status = keyof typeof labels
export type Project = { id: string; key: string; name: string }
export type Issue = {
  id: string; key: string; project: Project; title: string; updated: string
  doc: unknown; url: string
}
export type Page = { id: string; version: number; title: string; doc: unknown; url: string }
export type Link = { issueId: string; pageId: string; decisionId: string }
export type Row = { cells: string[]; heading: string; excerpt: string; malformed: boolean; reliableId: boolean }
export type Comparison = {
  status: Status; reason: string; rule?: Row; fact?: Row
  limitHours?: number; planHours?: number; checked: number; unchecked: number
  allowedRegions?: string[]; plannedRegion?: string
  check: string; ruleHash: string; factHash: string
}
export type Finding = Comparison & {
  id: string; issueId: string; key: string; title: string; issueUrl: string
  pageId?: string; pageTitle?: string; pageUrl?: string; version?: number; decisionId?: string
  updated: string; scanned: string; resolved: boolean; priorConflict: boolean
  freshness: 'current' | 'unknown' | 'changed'; fingerprint: string
  change?: string
  monitoredSince?: string
}
export type Monitoring = { enabled: boolean; enabledAt?: number; lastRun?: string; matched?: number; unavailable?: boolean }
export type Board = {
  monitoring?: Monitoring
  forecast?: Forecast
  linkVersion: number; linkNotice?: string
  project: Project; issueKey?: string; items: Finding[]; total: number; truncated: number
  checked: number; unchecked: number; scanned: string
}
export type Milestone = { time: string; title: string; detail: string }
export type Timeline = { events: Milestone[] }
export type Inspection = { issues: {key: string; title: string}[]; page: string; pageId: string; version: number; ids: string[] }
export type Draft = { operation: string; text: string; fingerprint: string; issueId: string }
export type Receipt = { operation: string; commentId?: string; url?: string; uncertain?: boolean }
export type RequestData =
  | { op: 'monitoring'; enabled: boolean }
  | { op: 'scan' | 'watch' }
  | { op: 'forecast' } & ForecastInput
  | { op: 'clearForecast' }
  | { op: 'timeline'; issueId: string; fingerprint: string }
  | { op: 'inspect'; key: string; page: string }
  | { op: 'link'; linkVersion: number; key: string; page: string; decisionId: string }
  | { op: 'unlink'; linkVersion: number; issueId: string }
  | { op: 'preview'; issueId: string; fingerprint: string }
  | { op: 'post' | 'reconcile'; draft: Draft }
export type Output = Board | Inspection | Draft | Receipt | Timeline
export type Question = 'explain' | 'changes' | 'priority' | 'draft' | 'summary'
export type Client = {
  call: (data: RequestData) => Promise<Output>
  open: (url: string) => Promise<void>
  explain: (key: string, question?: Question) => Promise<void>
  explainChange: (key: string, maximum: string, unit: string, displayed: Projection) => Promise<void>
  theme?: () => Promise<void>
  rovo: () => Promise<boolean>
  demo?: {
    simulateMonitor: () => Promise<void>
    lastIssueKey: string
    mutate: (change: string, key: string) => void
    value: (key: string) => string
    comments: (key: string) => string[]
  }
}
export class UserError extends Error {}
export function message(error: unknown) {
  return error instanceof UserError ? error.message : 'Could not complete the request. Check the product connections and retry.'
}
