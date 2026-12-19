import api, { route, type APIResponse } from '@forge/api'
import { kvs } from '@forge/kvs'
import { commentBody, commentText } from './adf'
import { UserError, type Project } from './model'
import { RejectedWrite, type Products, type Store } from './service'
import { numeric, issueKey } from './validation'

export const storage: Store = {
  get: key => kvs.get(key),
  set: (key, value) => kvs.set(key, JSON.parse(JSON.stringify(value))),
  remove: key => kvs.delete(key),
  async claim(key, value, temporary) {
    try {
      await kvs.set(key, value, { keyPolicy: 'FAIL_IF_EXISTS',
        ...(temporary ? { ttl: { value: 1, unit: 'MINUTES' as const } } : {}) })
      return true
    } catch (error) {
      if (await kvs.get(key)) return false
      throw error
    }
  },
}

async function read(request: Promise<APIResponse>, name: string) {
  const hint = name === 'Confluence' ? ' Connect Confluence on this Jira site and check page access.' : ' Check access and retry.'
  const res = await request.catch(() => { throw new UserError(name + ' could not be reached.' + hint) })
  if (res.status === 429) throw new UserError(name + ' is rate limiting requests. Please retry later.')
  if (!res.ok) throw new UserError(name + ' unavailable (' + res.status + ').' + hint)
  return res.json()
}
function projectOf(value: Project): Project {
  return { id: numeric(value.id), key: value.key, name: value.name }
}
export async function getProject(id: string) {
  return projectOf(await read(api.asUser().requestJira(route`/rest/api/3/project/${numeric(id)}`), 'Jira project'))
}

export async function atlassian(): Promise<Products> {
  const user = api.asUser()
  const server = await read(user.requestJira(route`/rest/api/3/serverInfo`), 'Jira')
  const origin = new URL(server.baseUrl).origin
  if (!origin.startsWith('https://')) throw new UserError('Could not verify this Jira site.')
  return {
    origin,
    async issue(id) {
      const data = await read(user.requestJira(route`/rest/api/3/issue/${id}?fields=summary,description,updated,project`), 'Jira issue')
      return {
        id: numeric(data.id), key: issueKey(data.key), project: projectOf(data.fields.project),
        title: data.fields.summary, updated: data.fields.updated, doc: data.fields.description,
        url: origin + '/browse/' + data.key,
      }
    },
    async page(id) {
      const data = await read(user.requestConfluence(route`/wiki/api/v2/pages/${numeric(id)}?body-format=atlas_doc_format`), 'Confluence')
      if (data.id !== id || data.status !== 'current' || !Number.isInteger(data.version?.number) || !data.body?.atlas_doc_format?.value) {
        throw new UserError('Publish a current Confluence page with a readable decision table.')
      }
      return {
        id, version: data.version.number, title: data.title, doc: data.body.atlas_doc_format.value,
        url: origin + '/wiki/pages/viewpage.action?pageId=' + id,
      }
    },
    async permission(id, action) {
      const data = await read(user.requestJira(route`/rest/api/3/mypermissions?issueId=${numeric(id)}&permissions=${action}`), 'Jira permissions')
      return data.permissions?.[action]?.havePermission === true
    },
    async post(id, text) {
      const response = await user.requestJira(route`/rest/api/3/issue/${numeric(id)}/comment`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ body: commentBody(text) }),
      })
      if ([400, 401, 403, 404, 413, 422, 429].includes(response.status)) {
        throw new RejectedWrite(`Jira rejected this comment (${response.status}). Check permissions, rescan and try again.`)
      }
      if (!response.ok) throw new Error('Unknown comment outcome')
      return (await response.json()).id
    },
    async find(id, text, actor) {
      const page = await read(user.requestJira(route`/rest/api/3/issue/${numeric(id)}/comment?orderBy=-created&maxResults=100`), 'Jira comments')
      for (const comment of page.comments) {
        if (comment.author?.accountId === actor && commentText(comment.body) === text) return numeric(comment.id)
      }
    },
  }
}
