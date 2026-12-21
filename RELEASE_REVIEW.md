# DecisionGuard release review · 22 December 2026

**Readiness** · Development 2.5.0 is deployed. Production remains at 2.0.0. The [verification log](OPEN_ISSUES.md) separates the earlier live flow from the latest tests and deployment. Follow the [release handoff](START_HERE.md).

| Priority | Source | Finding | Action |
| --- | --- | --- | --- |
| Pending | Forecast and history | The end-to-end browser test verified the predicted set and retained its earlier verification after a correction. | Repeat on an isolated hosted project before recording the verification flow. |
| Critical | Production lint and installation list | The account cannot upload a production manifest for validation. No production installations were listed. | A Deployer or Admin should validate this source and deploy after the remaining live checks. |
| Critical | Distribution | Independent installation and the public demo are unverified. | Check the existing Sharing link on a second site. Record the installed app. |
| Verified | Agent and resolver | Development 2.4.0 logged get-decision-evidence and preview-limit-change. The preview comparison returned same. | Show the response and citations in the video. |
| High | Storage and permissions | Two simulated users passed. A real second user has yet to exercise restricted reads and stale edits. | Use an isolated project with two authorized testers. |
| Fixed | Custom UI and browser tests | JSON was visible in chat and the copied Jira template omitted a required heading. | Natural questions now retain a short comparison ID. All four Jira examples copy as heading plus table. |

The candidate keeps the existing Forge identity, runtime, scopes and storage schema from development 2.3.0. The production schema transition is covered in [MIGRATION.md](MIGRATION.md).

## Candidate changes

- Delivery checks verify the stored author, issue and original body fingerprint using current Jira visibility. They never issue another POST.
- The parser isolates malformed rows only when the ID clearly belongs to another decision.
- Project links use a versioned entity and a conditional update. Test with two writers after draining legacy invocations.
- The impact dialog opens DecisionGuard Analyst with an optional scan reference. A changed source version or comparison requests a rescan.
- Setup shows observed results. Theme variables and narrow layouts were exercised locally. Check Jira's actual light and dark modes before release.

## Earlier review

Reviewed the manifest, package scripts, project and issue UI, product adapters, resolver, KVS service, parsers, Rovo actions, browser tests, demo and documentation. The following priorities reflect the [Codegeist rules](https://codegeist2026.devpost.com/rules) and [Forge distribution requirements](https://developer.atlassian.com/platform/forge/distribute-your-apps/).

| Severity | Source | Finding | Location | Description | Doc | Fix |
| --- | --- | --- | --- | --- | --- | --- |
| Critical | general | External access unverified | `manifest.yml`<br><pre><code>id: ari:cloud:ecosystem::app/244620ce-cc71-4dd1-96d9-da7642d476be</code></pre> | The generated installation URL matches the app ID and names both Jira and Confluence. The installation screen requires a signed-in check. | [Distribution](https://developer.atlassian.com/platform/forge/distribute-your-apps/) | Confirm Sharing and test the existing link on a separate authorized site with an external admin. |
| Critical | tests | Live demo evidence missing | `tests/adapters.test.ts:9`<br><pre><code>test('resolver and all four Rovo handlers use real Forge routes with simulated product responses', async t =&gt; {</code></pre> | The local rehearsal cannot verify native tables, site consent, live Rovo citations, comment delivery or external access. | [Rules](https://codegeist2026.devpost.com/rules) | Run the live journey, record actual use and publish an English YouTube demo under five minutes. |
| Warning | resolver | Comment audience needs review | `src/service.ts:188`<br><pre><code>const commentId = numeric(await this.products.post(issueId, text))</code></pre> | A Jira comment can disclose a Confluence rule to everyone who can read the comment. The author must check both audiences. | [Comments](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issue-comments/) | Use fictional records. Review the audience warning before posting. |
| Info | frontend | Reduced setup work | `ui/dialogs.tsx:74`<br><pre><code>const multiple = !item &amp;&amp; !board.issueKey</code></pre> | Project reviewers can paste up to four keys in one operation. Edit authorization is checked per issue before saving. | [Judge guide](JUDGES.md) | Implemented and covered by batch and browser tests. |
| Info | resolver | Scope of projected results | `src/impact.ts:14`<br><pre><code>if (!f.checked &#124;&#124; f.planHours === undefined &#124;&#124; !f.fact) return []</code></pre> | The preview uses only matching checked facts. A proposed limit cannot resolve a finding. | [Evidence contract](API_NOTES.md) | Implemented in UI and agent with tests for boundary values, isolation and exclusions. |

## Judging plan

| Criterion | Evidence to show |
| --- | --- |
| Technical implementation | Change an actual decision while a draft is open. Show a blocked write, the real comment link after re-review, and a fresh rescan. |
| Design | Paste all four keys, inspect paired evidence, follow the predicted issue and show the actual correction. |
| Potential impact | A release lead finds the 60-day discrepancy. Explicitly account for the two unchecked issues. Avoid speculative savings. |
| Originality | Predict how a change from 30 to 14 days affects a different issue. Publish it and compare the actual outcome. |
| Presentation | Start on the contradictory rows. End on one verified correction and one remaining conflict. Keep the real demonstration under five minutes. |

## Earlier security coverage and evidence gaps

The scanner results below apply to the earlier revision. They were not rerun on the candidate.

No confirmed exploitable finding was established by this focused review. The UI calls a Forge resolver. Product requests run as the current user, including permission checks for linking and posting. The four agent actions use fresh reads without writing project scans or Jira comments. No external fetch permissions, web triggers, anonymous modules or app-identity reads were observed in the app.

| Check | Coverage |
| --- | --- |
| FSRT v0.1.1 | Final local run completed, zero reported findings. Its log included control-flow warnings and its file list lacked useful paths. Coverage cannot be assumed complete. |
| OpenGrep 1.16.2 | Completed with zero findings and zero reported file errors across 18 listed files including the manifest, app source, UI and Vite config. Test files and generated bundles were outside that list. |
| Manual review | Focused on resolver identity, input validation, tenant boundaries, agent actions and comment confirmation. Read access must be exercised on the live tenant, including revocation between preview and confirmation. |

The pinned checker script used a local Windows PowerShell 5 download compatibility change. Binary checksum verification remained enabled. The generated reports are under the ignored `security-audit-artifacts/` directory. Dedicated Snyk, gitleaks, npm audit and unrelated rule packs for public endpoints, remotes, secrets, manifest configuration, auditing and miscellaneous dependencies were outside the focused review. No independent third-party security assessment or load test was performed.
