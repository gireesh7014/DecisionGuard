import { invoke, router, rovo } from '@forge/bridge'
import type { Client, Output } from '../src/model'

export const client: Client = {
  async call(data) {
    const raw = await invoke<{ result: Output; error?: string }>('decisionGuard', data)
    const response = 'body' in raw ? raw.body : raw
    if (response.error) throw new Error(response.error)
    return response.result
  },
  async open(url) { await router.open(url) },
  rovo: () => rovo.isEnabled(),
  async explain(key) {
    if (!await rovo.isEnabled()) throw new Error('Rovo is unavailable on this site.')
    await rovo.open({
      type: 'forge', agentName: 'DecisionGuard Analyst', agentKey: 'decisionguard-analyst',
      prompt: `Use get-decision-evidence for ${key}. Explain the checked scope with both source links. If a conflict is verified, use preview-correction and suggest the next step.`,
    })
  },
}
