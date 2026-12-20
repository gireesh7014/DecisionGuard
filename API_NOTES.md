# Platform and evidence contract

Reviewed against official references on 19 December 2026. Authenticated lint, development deployment and installation across Jira and Confluence passed. API behavior was exercised with simulated responses. A live user session is still needed for the [open checks](OPEN_ISSUES.md).

## Forge

- [Jira project page](https://developer.atlassian.com/platform/forge/manifest-reference/modules/jira-project-page/) and [issue panel](https://developer.atlassian.com/platform/forge/manifest-reference/modules/jira-issue-panel/) load the Custom UI resource `dist`. [Compatibility](https://developer.atlassian.com/platform/forge/app-compatibility/) declares Jira required and Confluence optional. A site administrator must also connect Confluence for page checks. No Global Apps EAP.
- The [Forge resolver](https://developer.atlassian.com/platform/forge/runtime-reference/forge-resolver/) takes identity from server context. Product requests use `api.asUser()` and `route`. The server checks project membership on each issue and limits panel requests to that issue. Inputs never supply an actor or a request host.
- The [DecisionGuard Analyst agent](https://developer.atlassian.com/platform/forge/manifest-reference/modules/rovo-agent/) registers four [action modules](https://developer.atlassian.com/platform/forge/manifest-reference/modules/rovo-action/) with `actionVerb: GET` and required string `issueKey`. `get-decision-evidence` reads one issue. `assess-linked-issues` uses a readable issue to identify the project. `preview-correction` regenerates a draft for an actual conflict. `preview-limit-change` takes `maximum` and `unit` as additional strings and compares the proposed duration with freshly readable facts. It excludes other pages, other checks, mismatched rule hashes and incomplete comparisons. These handlers run without storing scans or writing to Jira. All source text is untrusted data.
- The project link form accepts up to four keys at once. The service resolves canonical issue IDs, enforces project membership and checks edit permission on every issue before updating the shared list. An issue panel stays scoped to its current issue. A UI limit preview uses the timestamped scan already on screen. The agent reruns reads for its projection.
- [Bridge Rovo](https://developer.atlassian.com/platform/forge/apis-reference/ui-api-bridge/rovo/) uses `rovo.isEnabled()` then `rovo.open({type: 'forge', agentKey: 'decisionguard-analyst', agentName: 'DecisionGuard Analyst', prompt})`. Opening the sidebar returns no assessment. Verify the actual agent tool use on a site with Rovo enabled.

## Product requests

| Method and endpoint | Purpose | Scope |
| --- | --- | --- |
| [GET /rest/api/3/serverInfo](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-server-info/) | Same-site base URL for record links and URL validation | Any granted scope |
| [GET /rest/api/3/project/{id}](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-projects/) | Resolve current project as the user | `read:jira-work` |
| [GET /rest/api/3/issue/{idOrKey}](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issues/) | Fields `summary,description,updated,project`. Description is an ADF document | `read:jira-work` |
| [GET /wiki/api/v2/pages/{id}](https://developer.atlassian.com/cloud/confluence/rest/v2/api-group-page/) | `body-format=atlas_doc_format`. Read `version.number`, `status`, `title` and `body.atlas_doc_format.value` | `read:page:confluence` |
| [GET /rest/api/3/mypermissions](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-permissions/) | `issueId` and `permissions` select `EDIT_ISSUES` for project links or `ADD_COMMENTS` for posting | `read:jira-work` |
| [POST /rest/api/3/issue/{id}/comment](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issue-comments/) | JSON `body` is ADF v1 with a paragraph per line and two link marks. Capture returned ID | `write:jira-work` |
| [GET /rest/api/3/issue/{id}/comment](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issue-comments/) | Reconcile against the newest 100 visible comments with `orderBy=-created` and `maxResults=100` | `read:jira-work` |

## Structured rows

Use **Setup guide** to copy rich tables or recreate them from [judge instructions](JUDGES.md). Jira must have a heading node titled **Implementation facts**. Start with a native top-level table, exact header order, plain text cells, one row per ID. Matching is case-sensitive for ID, subject and attribute. Use single identifiers up to 64 characters, with letters, digits, underscores, dots or hyphens. Split text marks are supported. Merged cells, non-text content and multi-line values trigger review. Missing rows, duplicate rules or facts, drafts and ambiguous values cannot pass.

- `<=` accepts a nonnegative duration with up to nine integer and three fractional digits. `day`, `days`, `hour` and `hours` are accepted. Multiply days by 24. Equality passes.
- `storage_region` supports operator `in` with unit `region`. Enter distinct comma-separated codes, for example `eu-west-1,eu-north-1`. Jira supplies one code. Matching is case-insensitive and uses the whole code. This checks a team-provided list without validating provider availability.
- One supported comparison increments checked by one, including conflicts. Every other linked issue counts toward unchecked. Truncation is explicit. A fresh supported pass for the same issue, page and check can resolve a prior conflict. Read-only actions never resolve it.

## Storage and comments

[Forge KVS](https://developer.atlassian.com/platform/forge/storage-reference/kvs-api/) uses `storage:app` with installation isolation and a project prefix. Shared mappings store issue ID, page ID and decision ID. The latest scan per logical check stores evidence, excerpts, timestamps, normalized values, source identity, hashes and resolution state. No history is returned as a fallback on failed reads. Unlinking removes the active mapping, leaving old scan and receipt keys until storage is cleared. Use fictional content for judging.

The UI review sends the exact draft and an operation ID. At confirmation, the backend rereads the linked sources, compares the relevant content, regenerates the text, checks the target and user permission, and atomically reserves the operation with `keyPolicy: FAIL_IF_EXISTS`. A paragraph-only edit leaves the row hashes unchanged. The same evidence on the same check reuses its receipt even if the conflict later recurs.

A definite Jira rejection releases the reservation. Unknown outcomes keep it. Reconciliation checks author and complete body including review ID. If the comment cannot be found, the app blocks repeat posting. Deleted, edited, hidden or older comments can require manual inspection. Jira and KVS do not share a transaction. A source can change during the final network call. There is no exactly-once guarantee. Posting copies decision details to the issue audience, so the reviewer must confirm that sharing is appropriate.
