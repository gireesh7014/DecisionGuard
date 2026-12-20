# Verification log · 20 December 2026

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

Complete the [live cutover checks](MIGRATION.md#development-deployment) in development before requesting production authorization. For each live run record the date, revision, actor role, environment, deployment version, installation major version and connected products. Include the exact scenario, observed result and a private reference to redacted evidence. Distinguish Passed, Failed, Blocked and Not run.

1. Open the existing demo site as the signed-in user. Verify the Jira project page, issue panel, user consent, native editor tables, actual page version reads and all four outcomes. See the [live walkthrough](JUDGES.md#prepare-a-test-area).
2. Use fictional records to verify stale drafts, the Jira comment ID and URL, access revocation, and correction on rescan. Test the KVS conditional write under concurrent confirmations.
3. Demonstrate **DecisionGuard Analyst** using real action calls and real citations. Until then, leave the Best Agents claim out of the submission. Verify the portal and consent flow on a second user.
4. Check **Sharing** in [DecisionGuard Distribution](https://developer.atlassian.com/console/myapps/244620ce-cc71-4dd1-96d9-da7642d476be/manage/distribution). Have an authorized external admin install from the existing link on a fresh Jira and Confluence test site and follow the [walkthrough](JUDGES.md). Leave access active for the judges.
5. Record the real flow, publish a public YouTube demo under five minutes and submit the required fields and working links on Devpost. See [the submission checklist](DEVPOST.md).

## Operational limits

- The four-issue cap remains in place until real invocation times are measured. The app uses two simultaneous issue reads and deduplicates page reads within a scan.
- One linked decision per issue. No automatic requirement discovery, scheduled scans or inferred approvals. The installed app uses Confluence as its decision source. Live page access under a signed-in user's permissions still needs verification.
- Freshness is established on a read, preview or confirmation. An open screen can age. The final read and Jira write cannot be made atomic across products.
- Unknown comment outcomes block automatic resubmission. The latest 100 visible comments are checked. An unresolved receipt requires human inspection. No automatic deletion of old scan and receipt keys on unlink.
- Use fictional material for the public demo. The app retains account IDs in posting records and can retain source excerpts. The [privacy policy](PRIVACY.md) describes this behavior. Personal data reporting and erasure handling remain open work under [Atlassian's privacy guidance](https://developer.atlassian.com/platform/forge/user-privacy-guidelines/).
