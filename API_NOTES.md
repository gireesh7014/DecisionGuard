# Platform and evidence contract

Updated 22 December 2026. The [verification log](OPEN_ISSUES.md) separates observed development behavior, automated checks and pending release work.

## Forecast and history

The project resolver supports `forecast` and `clearForecast`. A preview alone is read-only. The server checks a reference to the displayed scan, rereads all sources and recomputes the affected issues before saving. One snapshot per project and reviewer uses the existing Forge KVS scope. A new proposal replaces that reviewer's earlier proposal. The issue panel cannot change project forecasts.

A recorded project scan checks link version, accessible scope, comparison identities, Jira row fingerprints, other decisions, proposed hours and the exact set of conflicting issue keys. A different set with the same count cannot verify. A page-only edit that leaves the original rule unchanged keeps the proposal pending. A separate timestamp marks the first verified scan for the saved snapshot.

The `timeline` resolver rechecks current issue and page access and the selected fingerprint before returning up to 12 recorded check events. It may add the active personal forecast, its earlier verification on the same accessible scope and the latest personal correction if Jira confirms the original comment is still visible. Changes between scans and older comments are not reconstructed.

## Agent preview

The chat prompt now includes a 20-character preview ID derived from the comparison fingerprint. Older prompts can still supply the full 64-character reference. The ID is a change indicator only. The service rereads the sources with the current user's access. A missing ID yields `unknown`. An inconsistent ID yields `changed`. An action completion log reports only the action name and comparison state. An action can complete with unchecked findings, so also verify the visible citations and counts.

## Forge

- [Jira project page](https://developer.atlassian.com/platform/forge/manifest-reference/modules/jira-project-page/) and [issue panel](https://developer.atlassian.com/platform/forge/manifest-reference/modules/jira-issue-panel/) load the Custom UI resource `dist`. [Compatibility](https://developer.atlassian.com/platform/forge/app-compatibility/) declares Jira required and Confluence optional. A site administrator must also connect Confluence for page checks. No Global Apps EAP.
- The [Forge resolver](https://developer.atlassian.com/platform/forge/runtime-reference/forge-resolver/) takes identity from server context. Product requests use `api.asUser()` and `route`. The server checks project membership on each issue and limits panel requests to that issue. Inputs never supply an actor or a request host.
- The [DecisionGuard Analyst agent](https://developer.atlassian.com/platform/forge/manifest-reference/modules/rovo-agent/) registers four [action modules](https://developer.atlassian.com/platform/forge/manifest-reference/modules/rovo-action/) with `actionVerb: GET` and required string `issueKey`. `get-decision-evidence` reads one issue. `assess-linked-issues` uses a readable issue to identify the project. `preview-correction` regenerates a draft for an actual conflict. `preview-limit-change` takes `maximum` and `unit` as additional strings, plus an optional `scanReference` from the preview and compares the proposed duration with freshly readable facts. It excludes other pages, other checks, mismatched rule hashes and incomplete comparisons. These handlers run without storing scans or writing to Jira. All source text is untrusted data.
- The project link form accepts up to 10 keys at once and the versioned project list holds up to 20 links. The service resolves canonical issue IDs, enforces project membership and checks edit permission on every issue before updating the shared list. It processes up to four issues concurrently and shares Confluence reads within a scan. An issue panel stays scoped to its current issue. A UI limit preview uses the entire timestamped scan already on screen. The agent reruns reads for its projection.
- [Bridge Rovo](https://developer.atlassian.com/platform/forge/apis-reference/ui-api-bridge/rovo/) uses `rovo.isEnabled()` then `rovo.open({type: 'forge', agentKey: 'decisionguard-analyst', agentName: 'DecisionGuard Analyst', prompt})`. The impact prompt carries the issue key, limit, unit and a comparison fingerprint. The tool reports `displayedScan` as `same`, `changed` or `unknown`. The reference covers the decision, page version, compared plans, effects and excluded count. It grants no access. Opening the sidebar returns no assessment. Verify the actual agent tool use on a site with Rovo enabled.

## Background monitoring

The [hourly Forge trigger](https://developer.atlassian.com/platform/forge/manifest-reference/modules/scheduled-trigger/) invokes `scheduled.monitor` with a 600-second runtime limit. The handler discovers enabled projects using [KVS prefix queries](https://developer.atlassian.com/platform/forge/storage-reference/kvs-api-query/) in pages of 20. It checks the current setting and links directly before reading sources. After 510 seconds it defers remaining projects and saves the next project ID for the next invocation. A completed observation less than 45 minutes old skips a repeat run for the same activation and link version. Failures in individual projects do not stop other projects.

Only this handler uses `api.asApp()`. It receives read operations for Jira issues and Confluence pages. It shares the interactive comparison engine and stores one compact snapshot per project. It discards results when activation or link version changes during a run. The UI obtains a fresh comparison as the viewer before showing a matching observation. Missing access, different evidence and different link versions suppress the corresponding matches. No scheduled run writes reviewer history, forecasts, comments or source documents.

## Product requests

| Method and endpoint | Purpose | Scope |
| --- | --- | --- |
| [GET /rest/api/3/serverInfo](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-server-info/) | Same-site base URL for record links and URL validation | Any granted scope |
| [GET /rest/api/3/project/{id}](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-projects/) | Resolve current project as the user | `read:jira-work` |
| [GET /rest/api/3/issue/{idOrKey}](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issues/) | Fields `summary,description,updated,project`. Description is an ADF document | `read:jira-work` |
| [GET /wiki/api/v2/pages/{id}](https://developer.atlassian.com/cloud/confluence/rest/v2/api-group-page/) | `body-format=atlas_doc_format`. Read `version.number`, `status`, `title` and `body.atlas_doc_format.value` | `read:page:confluence` |
| [GET /rest/api/3/mypermissions](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-permissions/) | Check `EDIT_ISSUES` and `ADD_COMMENTS` by issue ID. Changing monitoring requires `ADMINISTER_PROJECTS` for the Forge project ID. | `read:jira-work` |
| [POST /rest/api/3/issue/{id}/comment](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issue-comments/) | JSON `body` is ADF v1 with a paragraph per line and two link marks. Capture returned ID | `write:jira-work` |
| [GET /rest/api/3/issue/{id}/comment](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issue-comments/) | Reconcile against the newest 100 visible comments with `orderBy=-created` and `maxResults=100` | `read:jira-work` |
| [GET /rest/api/3/issue/{id}/comment/{commentId}](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issue-comments/) | Verify visibility, author and approved text when the receipt already has a comment ID | `read:jira-work` |

## Structured rows

Use **Setup guide** to copy rich tables or recreate them from [judge instructions](JUDGES.md). Jira must have a heading node titled **Implementation facts**. Start with a native top-level table, exact header order, plain text cells, one row per ID. Matching is case-sensitive for ID, subject and attribute. Use single identifiers up to 64 characters, with letters, digits, underscores, dots or hyphens. Split text marks are supported. Merged cells, non-text content and multi-line values trigger review. Missing rows, duplicate rules or facts, drafts and ambiguous values cannot pass. A malformed row is isolated only when an intact header and a reliable ID establish that it belongs to a different decision. Ambiguous identifiers stay in the selected comparison.

- `<=` accepts a nonnegative duration with up to nine integer and three fractional digits. `day`, `days`, `hour` and `hours` are accepted. Multiply days by 24. Equality passes.
- `storage_region` supports operator `in` with unit `region`. Enter distinct comma-separated codes, for example `eu-west-1,eu-north-1`. Jira supplies one code. Matching is case-insensitive and uses the whole code. This checks a team-provided list without validating provider availability.
- One supported comparison increments checked by one, including conflicts. Every other linked issue counts toward unchecked. Truncation is explicit. A fresh supported pass for the same issue, page and check can resolve a prior conflict. Read-only actions never resolve it.

## Storage and comments

[Forge KVS](https://developer.atlassian.com/platform/forge/storage-reference/kvs-api/) uses `storage:app` with installation isolation and a project prefix. The [versioned project entity](MIGRATION.md) stores the link list separately from KVS findings and receipts. It preserves the legacy KVS list as a backup. Scans and agent calls never initialize the entity. The latest scan per logical check stores evidence, excerpts, timestamps, normalized values, source identity, hashes and resolution state. No history is returned as a fallback on failed reads. Unlinking removes the active mapping, leaving old scan and receipt keys until storage is cleared. Use fictional content for judging.

The UI review sends the exact draft and an operation ID. At confirmation, the backend rereads the linked sources, compares the relevant content, regenerates the text, checks the target and user permission, and atomically reserves the operation with `keyPolicy: FAIL_IF_EXISTS`. A paragraph-only edit leaves the row hashes unchanged. The same evidence on the same check reuses its receipt even if the conflict later recurs.

A definite Jira rejection releases the reservation. Unknown outcomes keep it. Reconciliation checks current issue and comment visibility, the stored author and a digest of the complete original body including the review ID. It does not reread the old conflict or use the client text as evidence. Legacy attempts without matching metadata require manual inspection. If the comment cannot be found, the app blocks repeat posting. Deleted, edited, hidden or older comments can require manual inspection. Jira and KVS do not share a transaction. A source can change during the final network call. There is no exactly-once guarantee. Posting copies decision details to the issue audience, so the reviewer must confirm that sharing is appropriate.
