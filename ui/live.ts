import { invoke, router, rovo, view } from '@forge/bridge'
import { changePrompt, evidencePrompt } from './proposal'
import type { Client, Output } from '../src/model'

export const client: Client = {
  async call(data) {
    const raw = await invoke<{ result: Output; error?: string }>('decisionGuard', data).catch(() => {
      if (data.op === 'post' || data.op === 'reconcile') {
        // The server may already have posted. Offering only reconciliation prevents a blind resend.
        return { result: { operation: data.draft.operation, uncertain: true }, error: undefined }
      }
      if (data.op === 'link' || data.op === 'unlink') throw new Error('Could not confirm the edit. Check refreshed links before trying again.')
      throw new Error('The connection to DecisionGuard was interrupted. Check your connection and retry.')
    })
    const response = 'body' in raw ? raw.body : raw
    if (response.error) throw new Error(response.error)
    return response.result
  },
  async open(url) { await router.open(url) },
  theme: () => view.theme.enable(),
  async explainChange(key, maximum, unit, displayed) {
    if (!await rovo.isEnabled()) throw new Error('Rovo is unavailable on this site.')
    await rovo.open({
      type: 'forge', agentName: 'DecisionGuard Analyst', agentKey: 'decisionguard-analyst',
      prompt: await changePrompt(key, maximum, unit, displayed),
    })
  },
  rovo: () => rovo.isEnabled(),
  async explain(key, question) {
    if (!await rovo.isEnabled()) throw new Error('Rovo is unavailable on this site.')
    await rovo.open({
      type: 'forge', agentName: 'DecisionGuard Analyst', agentKey: 'decisionguard-analyst',
      prompt: evidencePrompt(key, question),
    })
  },
}
