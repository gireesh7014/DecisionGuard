# Verification log · 22 December 2026

## Development 2.7.0 and production 2.3.0

Forge recorded successful deployments of commit `f86ba0d` at 07:35:27 UTC in development and 07:37:06 UTC in production. Both used the same production UI build, permissions and storage schema. Type checking, 55 tests, the Edge suite, the production build and Forge lint for both environments passed. Both `project-links` indexes were ACTIVE after deployment.

The demo site remains up to date with Jira and Confluence in development. Production had zero installations before and after deployment. The release left the demo records and distribution settings unchanged. Hourly monitoring requires a project administrator to opt in. The judge installation link and live feature checks remain unverified.

## Local hourly monitoring

The 55 automated tests, type check, Edge browser suite and both builds passed. The browser test closed both sessions before invoking the local worker. On reopening, the administrator matched 18 of 18 results. A reviewer without page access matched zero and could not disable monitoring. Separate simulated Forge tests exercised the scheduled handler, pagination, duplicate runs, a corrupt project, app-only reads and admin permission checks.

The scheduled worker has not been verified on a live project. Verify the first scheduled timestamp on an opted-in test project with the dashboard closed between visits. Check app access to both products and verify the first-seen time against a changed plan. Confirm a restricted account cannot see the observation and that disabling monitoring stops further project checks.

## Local build with 20 linked issues

Type checking, 50 automated tests, production and local builds, and the Edge browser suite passed. Two isolated browser sessions used a shared simulated store. Concurrent edits preserved the first committed change. Revoking one reviewer's simulated page access blocked an open correction. The full PDF contained 20 findings. The restricted PDF contained 20 unavailable entries with no issue keys, decision IDs, source links or previous plan values. The service tests also checked that concurrent submissions of the same correction produced one simulated Jira comment.

Hosted timing with 20 links, PDF downloads in Jira and permission changes between two real Atlassian users remain unverified. No shared demo records were edited.

## Development 2.6.0 and production 2.2.0

Forge accepted both deployments using the same production bundle, permissions and schema. Both project-links indexes were ACTIVE. The existing development site still had Jira and Confluence connected. Forge listed zero production installations after deployment. No Jira or Confluence test data was changed during release.

TypeScript, 45 automated tests, the production and local builds, Edge browser flows and Forge lint passed. A local test generated 30 limit changes with plans one hour above and below each proposed maximum. All 30 previews identified the exact issue that conflicted after the simulated publication. Each case excluded an unrelated subject and an incomplete plan.

The Edge suite exercised the decision map, changing sample values, verifying a simulated correction, custom tables, report copying, automatic refresh after a simulated source edit and Rovo routing with a simulated host. Verify the new briefing and automatic refresh in the installed Jira app. The independent judge installation and two-editor exercise are still open.

### Automated timing exercise

The browser read the visible values or labels, selected the corresponding ticket and repeated the exercise in the opposite order. Opening the local page through reaching the exercise took 1.46 seconds. Both modes answered all three questions correctly on both runs.

| First mode | Manual values | DecisionGuard findings |
| --- | ---: | ---: |
| Manual | 0.24 s | 0.20 s |
| DecisionGuard | 0.13 s | 0.19 s |

These timings reflect Playwright and browser scheduling. The faster mode changed between runs. No human speed or business savings claim follows from this test. To repeat it with Node 24 on PATH, build the local preview with `npm run build:preview`, serve it with `npx vite preview --mode preview-local --outDir ../preview --host 127.0.0.1 --port 4183 --strictPort`, then run `npx tsx tests/timed-review.ts` in another terminal. The script saves screenshots and JSON in `.artifacts`.

## Production 2.1.0

On 22 December 2026 at 04:34:57 UTC, Forge recorded a successful production deployment from `8be2f80` after the contributor received production access. The application code and manifest match development 2.5.0. TypeScript, all 40 automated tests, the Vite production build, the Edge browser checks and production lint passed.

Forge reported zero production installations before and after deployment. The default `project-links` index was ACTIVE. No site was installed or upgraded. The independent Jira and Confluence installation, hosted forecast verification and two-editor test remain open. See [the handoff](START_HERE.md).

## Development 2.5.0

The application source at `d45ca1e` passed the TypeScript check, 40 automated tests, production bundle build and development lint. Forge deployed development 2.5.0. Jira and Confluence remained connected at major 2 with an active project-links index. Production lint still returned Permission denied, and production was left unchanged.

The Edge test used fictional data to save and verify a 14-day forecast, reject an obsolete comment, simulate a reviewed correction, show the earlier verification in history and check revoked access. It also covered all readiness states, filters, five example comparisons, setup, dark theme fallbacks, narrow screens and Rovo menu routing with a simulated host. The example workspace has no live product writes.

On 22 December the signed-in evaluator confirmed the deployed Jira project's **Setup guide → Explore sample workspace → Data residency** showed the expected us-east-1 conflict. This verifies the deployed sample experience with fictional rows.

Check the new forecast and history journey with real records in an isolated test project, verify contextual Rovo responses on site and complete the independent installation checks. The earlier live Rovo results below cover version 2.4.0.

## Development 2.4.0 and release evidence

Candidate based on `66d8db8`. Times below are UTC. The live workflow observations come from the evaluator's screenshots and report on 2.3.0 before the prompt and guide update. The Forge CLI checks were run separately.

| Status | Source | Observation |
| --- | --- | --- |
| Passed | Evaluator, Jira and Confluence development | Four native-table examples linked to DATA-04. The 30-day maximum found one 90-day conflict and one 30-day match. One ticket needed review and the backup was unrelated. Two checks completed. |
| Passed | Forge development log, 15:28:30 | A project-links transaction committed at version 2. The log contains no project identity. This establishes a hosted write, without proving a race between editors. |
| Observed | Evaluator, Rovo sidebar | The 14-day preview and response showed one conflict becoming two and cited the newly affected Jira issue and Confluence decision. A separate explanation identified the 60-day gap. The original screenshots do not prove the exact action invocation. |
| Passed | Evaluator, published v2 and Jira activity | The user reported the obsolete draft was blocked. The scan showed two conflicts. One visible reviewed comment cited 90 versus 14 days. Updating that Jira fact to 14 produced Resolved on rescan while the 30-day plan remained in conflict. |
| Passed | Local Windows, Node 24.24.0 | Type checking, 35 tests, production build, headless Edge journey and development lint passed. Two simulated users shared a store during concurrent edits. A restricted simulated teammate could neither read cached decision evidence nor change links. Browser checks included rich clipboard data for all four examples and the manual fallback. |
| Passed | Forge CLI, development | After a timeout during validation, the retry passed full validation and deployed 2.4.0 at 18:19:49. Both Jira and Confluence remain connected on major 2, up to date. The project-links default index is ACTIVE. |
| Blocked | Production access | Both production lint attempts returned Permission denied when requesting the manifest upload URL. Production had no installations. No production deployment or site upgrade was performed. |
| Passed | Forge logs and evaluator, development 2.4.0 | The evaluator reported a response after opening the 7-day EXP-2 preview. At 18:21:57.772 the evidence function completed get-decision-evidence. At 18:21:58.342 the impact function completed preview-limit-change with comparison state **same**. The action verified the displayed comparison against its fresh read. Logs omit proposal values, links and answer text, so check these on screen when recording. |
| Pending | Independent tester | Check two real users, restricted access, a fresh installation via Sharing, the public video and submission. See [the handoff](START_HERE.md). |

## Prior verification · 20 December 2026

**Development build 2.3.0** · The deployed code is [0936d24](https://github.com/gireesh7014/DecisionGuard/commit/0936d24e8b4c797a50b7fb5fd04516245e020c39), based on the review baseline `ebd92c1aa95e6140cd0db81cd5b74ece52cffad3` and the intervening commit `ee93c2e`. Production still serves the earlier 2.0.0 build. This log distinguishes local checks, Forge deployment and evidence from an installed session.

| Status | Actor and environment | Scenario and observed result |
| --- | --- | --- |
| Passed | Developer, Windows, Node 24.24.0 | TypeScript check and all 33 automated tests passed. The Vite production module graph included `ui/live.ts` and excluded `ui/local.ts` and `ui/fixtures.ts`. |
| Passed | Developer, simulated Jira and Confluence | A timeout followed by a corrected fact or changed rule returned the original comment receipt with a count of one. Tests covered missing access, tampering, legacy attempts and blocked stale submissions. |
| Passed | Developer, ADF fixtures | Other decision IDs with missing cells preserved the selected fingerprint. Ambiguous IDs, duplicate rows and damaged headers remained unchecked. The 14-day change produced the predicted second conflict. Only the corrected issue resolved. |
| Passed | Developer, in-memory store and real SDK builder with mocked transport | Conditional initialization, two writers, lost replies, failed reads, version checks and empty list persistence passed. Verified the serialized condition against `@forge/kvs` 2.1.5. |
| Passed | Developer, local Edge and Playwright | Project flow, disabled local Rovo, 320–1360 px layouts, keyboard focus, preserved input, long titles and dialogs passed. An instrumented browser tested the panel, theme tokens and launch failure. |
| Passed | Developer, simulated resolver and agent calls | The four tools used simulated product responses. The proposal carried the key, 14 days and a scan reference. A new source version prompted a rescan. |
| Passed | Authenticated developer, Forge CLI | `forge lint -e development` reported no issues. Development listed one up-to-date major version 2 installation with both products. Production listed no installations. |
| Passed | App developer, Forge development, 13:43 IST | Deployed code 0936d24 as 2.2.0 with link edits paused. Owner confirmed no competing editors. The demo installation listed Jira and Confluence, major 2 up to date. The default `project-links` index reported ACTIVE. |
| Passed | App developer, Forge development, 13:45 IST | After the pause and drain window, enabled versioned edits and deployed the same revision as 2.3.0. The demo installation remained on major 2, up to date with both products. The default index remained ACTIVE. The first post-deploy log query had zero matching transaction confirmations. A deployment does not import any project's links. |
| Failed | Initial local tooling attempts | The sandbox failed a Windows user lookup in tsx. The same tests passed outside the sandbox. The CLI rejected an unsupported deployment list flag. The plain list command succeeded. |
| Blocked | Live site editor and second user | Browser sign-in and a second authorized tester are needed for native tables, live Rovo citations, Jira comment, revoked access and consent. |
| Blocked | External non-contributor site admin | No fresh external Jira and Confluence site was supplied. A signed-out installer response cannot establish Sharing mode or judge access. |
| Not run | Candidate release | The first hosted link transaction, concurrent live edits, production upgrade, live recording, YouTube publication and Devpost submission are outstanding. |

## Files changed since the review baseline

- Manifest and service — `manifest.yml`, `src/compare.ts`, `src/forge.ts`, `src/impact.ts`, `src/index.ts`, `src/links.ts`, `src/model.ts`, `src/parser.ts`, `src/service.ts`
- UI — `ui/Impact.tsx`, `ui/dialogs.tsx`, `ui/fixtures.ts`, `ui/live.ts`, `ui/local.ts`, `ui/main.tsx`, `ui/proposal.ts`, `ui/style.css`
- Tests — `tests/adapters.test.ts`, `tests/browser.ts`, `tests/guard.test.ts`, `tests/links.test.ts`
- Documentation — `API_NOTES.md`, `DEMO_SCRIPT.md`, `DEVPOST.md`, `JUDGES.md`, `MIGRATION.md`, `OPEN_ISSUES.md`, `PRIVACY.md`, `README.md`, `RELEASE_REVIEW.md`, `START_HERE.md`
- Demo — `demo/Judge-guide.html`, `demo/Judge-guide.pdf`, `demo/decision-checks.png`, `demo/limit-preview.png`

## Earlier release evidence

The generated installation URL matched the app ID and both products. A signed-out request reached Atlassian. Keep the signed value outside Git.

| Check | Result |
| --- | --- |
| Project-local Node 24.24.0 and Forge CLI 16.2.0 | Installed. System Node 22.11.0 is below the supported CLI minimum. The Windows launcher selects the local runtime. |
| TypeScript and Vite production build | Passed. The production resource is `dist`. The fictional adapter is excluded. |
| Domain, service, manifest and adapter tests | 21 passed. Includes the actual resolver and four action handlers with simulated Jira, Confluence and storage responses. |
| Local browser journey | Passed in headless Edge, including linking, changed-rule rejection, simulated comment, manual correction, access failure, filters and viewport widths from 320 to 1360 pixels. |
| Local manifest validation | Passed the full validator in the CLI’s bundled `@forge/manifest` against the built resource. |
| `forge whoami` and `forge lint -e development` | Signed in. Authenticated lint passed with no issues. |
| `forge deploy -e development` | Version 2.1.0 deployed. The revision includes batch linking and a read-only impact preview. |
| `forge deploy -e production` | Version 2.0.0 deployed, then confirmed with `forge deploy list -e production`. |
| Judge materials | Two-page [PDF](demo/Judge-guide.pdf), standalone [copyable tables](demo/Judge-guide.html) and a 1m55s [local rehearsal](demo/DecisionGuard-preview.mp4) with English captions. No public video or submission has been verified. |
| `forge install list -e development` | One installation lists **Jira (Required), Confluence** at the latest major version 2, status **Up-to-date**. The demo site and current development deployment expire on 19 March 2027. |

## Required for a live submission

Complete outstanding [live cutover checks](MIGRATION.md#development-deployment) in an isolated project. For each live run record the date, revision, actor role, environment, deployment version, installation major version and connected products. Include the exact scenario, observed result and a private reference to redacted evidence.

1. Verify the issue panel and consent flow with a second user. See the [live walkthrough](JUDGES.md#prepare-a-test-area).
2. Use isolated fictional records to verify access revocation and the conditional write under concurrent confirmations.
3. Demonstrate **DecisionGuard Analyst** using real action calls and real citations. Until then, leave the Best Agents claim out of the submission. Verify the portal and consent flow on a second user.
4. Check **Sharing** in [DecisionGuard Distribution](https://developer.atlassian.com/console/myapps/244620ce-cc71-4dd1-96d9-da7642d476be/manage/distribution). Have an authorized external admin install from the existing link on a fresh Jira and Confluence test site and follow the [walkthrough](JUDGES.md). Leave access active for the judges.
5. Record the real flow, publish a public YouTube demo under five minutes and submit the required fields and working links on Devpost. See [the submission checklist](DEVPOST.md).

## Operational limits

- Measure full-project scan times in Forge before relying on the expanded limit. DecisionGuard scans up to 20 links, processes four issues at a time and deduplicates page reads within each scan.
- One linked decision per issue. No automatic requirement discovery or inferred approvals. Hourly checks are off by default. A second user's restricted view still needs verification on a hosted site.
- Freshness is established on a read, preview or confirmation. An open screen can age. The final read and Jira write cannot be made atomic across products.
- Unknown comment outcomes block automatic resubmission. The latest 100 visible comments are checked. An unresolved receipt requires human inspection. No automatic deletion of old scan and receipt keys on unlink.
- Use fictional material for the public demo. The app retains account IDs in posting records and can retain source excerpts. The [privacy policy](PRIVACY.md) describes this behavior. Personal data reporting and erasure handling remain open work under [Atlassian's privacy guidance](https://developer.atlassian.com/platform/forge/user-privacy-guidelines/).
