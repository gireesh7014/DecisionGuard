# DecisionGuard

[Judge setup and example data](JUDGES.md) · [Submission checklist](START_HERE.md) · [Release review](RELEASE_REVIEW.md)

Catch a changed decision before a team ships work based on the old one. An engineering lead links a Jira issue to a specific decision on a Confluence page. DecisionGuard compares the two rows, shows the supporting evidence, drafts a Jira correction comment, and verifies the human edit on rescan.

**For judges** · Open the installation link supplied with the Devpost entry as a site admin. Install DecisionGuard for **Jira and Confluence on the same test site**. Follow the [four-issue walkthrough](JUDGES.md) to predict which additional ticket would conflict with a 14-day limit. The preview requires no comment or Rovo access.

**Release status** · The same revision was deployed as **production 2.0.0** and **development 2.1.0**. The installation link has been generated. External installation, testing on live records, the public video and submission remain unverified. See [open checks](OPEN_ISSUES.md).

[Interactive judge guide](demo/Judge-guide.html) · [Printable guide](demo/Judge-guide.pdf) · [Narrated local preview](demo/DecisionGuard-preview.mp4) · [Captions](demo/DecisionGuard-preview.srt)

**Try a decision before publishing it.** Select **Preview limit change** on a checked duration, change 30 days to 14, and inspect the newly affected ticket. The preview compares only issues checked against that exact decision in the current scan. It leaves approval, history and Jira unchanged.

## First live check on the existing installation

Run `.\decisionguard.cmd forge install list -e development` to find the demo site. Open it in a browser under the same Atlassian account, select a Jira software project and open **DecisionGuard (development)** from the project navigation. Grant consent when prompted. A new project starts with no links.

Use **Setup guide** to copy the native tables. Publish the 30-day rule in Confluence and put the 90-day fact under an **Implementation facts** heading in one Jira issue. Link that issue to the page, select DATA-04, and check for a 60-day discrepancy. Choose **Explain with Rovo** and verify the agent's source citations. Continue with the [four-issue walkthrough](JUDGES.md#prepare-a-test-area).

## Try it on this Windows checkout

The project-local tools in `.tools` include Node 24 and Forge. The launcher disables Forge CLI usage analytics for its own process. From PowerShell in this folder, run `.\decisionguard.cmd demo` and open the loopback address Vite prints. No Atlassian sign-in is needed for this mode.

1. Select EXP-101. Compare the 90-day plan with the 30-day maximum. Expand **Source rows**.
2. Choose **Review correction**. Use **Simulate a changed rule before posting**, then simulate the comment. The stale draft is blocked. Rescan and inspect the changed limit.
3. Review again, simulate the comment and close the dialog. The conflict remains open.
4. Click **Edit demo sources**, enter 14, save the Jira fact, then rescan. Look for **Resolved on rescan**.
5. Revoke and restore page access through the preview controls. Reset or reload to start over.

Local mode uses fictional, in-memory sources and comment receipts. Its scans, draft checks, and resolution logic use the same service as Forge. The production build selects `ui/live.ts` at compile time. Rovo is only available on a connected site.

## Fresh checkout

Use a [supported Node 24 LTS](https://developer.atlassian.com/platform/forge/getting-started/) (24.22.1 or later in the 24 line) and npm. Node 24.24.0 and Forge CLI 16.2.0 were used locally.

```sh
npm ci
npm run dev
npm run check
npm run test:browser
```

Run the checks in another terminal while the preview is open. `check` runs TypeScript, tests and the production build. Browser tests start an isolated Vite server and use headless Edge via Playwright. Set `BROWSER_CHANNEL=chrome` to use installed Chrome. Browser screenshots go to `.artifacts/`. `npm run build:preview` writes a separate preview bundle. Never deploy `preview/`.

Windows users who want the same isolated CLI setup can install `npm.cmd install --prefix .tools node@24 @forge/cli@16.2.0`, then `npm.cmd ci`. The launcher prioritizes that local runtime. Use `.\decisionguard.cmd check` and `.\decisionguard.cmd browser`. Other platforms can install the [Forge CLI](https://developer.atlassian.com/platform/forge/getting-started/) and use `forge` directly in place of `.\decisionguard.cmd forge` below.

## Get a real Atlassian site and run the app

1. [Create a scoped token](https://id.atlassian.com/manage-profile/security/api-tokens) for **Forge** with the recommended CLI scopes. Enter it only at the interactive login prompt. Keep it out of source control, chat, recordings and screenshots.
2. This checkout is registered as **DecisionGuard** in the DecisionGuard Developer Space. Preserve the app ID in `manifest.yml`. Contributors should use the existing registration. To create an independent copy under a different owner, work in a separate checkout and follow [Forge registration](https://developer.atlassian.com/platform/forge/cli-reference/register/).
3. Sign in and check the existing development installation. [Demo site provisioning](https://developer.atlassian.com/platform/forge/provision-a-demo-development-site/) reuses the account's active site. Verify the returned site before installing.

```powershell
.\decisionguard.cmd forge login
.\decisionguard.cmd forge whoami
.\decisionguard.cmd forge site provision
.\decisionguard.cmd forge install list -e development
```

After changing code, build and deploy the development version.

```powershell
.\decisionguard.cmd check
.\decisionguard.cmd forge lint -e development
.\decisionguard.cmd forge deploy -e development
```

For a **first install** on a confirmed test site, install Jira first and connect Confluence on that same site. If both products are already connected, skip these install commands.

```powershell
.\decisionguard.cmd forge install --demo-site -p Jira -e development
.\decisionguard.cmd forge install --demo-site -p Confluence -e development
.\decisionguard.cmd forge install list
```

For an existing site use `-s your-site.atlassian.net` in place of `--demo-site`. Run `forge install --upgrade` for the relevant installation after adding scopes or a major version. Rebuild **before** deploying UI changes. Follow [the real-site walkthrough](JUDGES.md) using sample records you create in a test project and space. Verify permissions, actual source links, a Rovo tool call, a reviewed comment and the rescan.

## Release for judging

The production build is deployed. Its signed installation link is kept outside the repository. The owner can check **Sharing** and copy the existing Jira and Confluence link in [DecisionGuard Distribution](https://developer.atlassian.com/console/myapps/244620ce-cc71-4dd1-96d9-da7642d476be/manage/distribution). Keep this build unlicensed and out of Marketplace submission while using [link distribution](https://developer.atlassian.com/platform/forge/distribute-your-apps/). See the [privacy policy](PRIVACY.md) and [evaluation terms](TERMS.md).

Have a second authorized admin install from that link on a fresh site, connect both products and follow [JUDGES.md](JUDGES.md). Leave sharing enabled through judging. Record the [demo](DEMO_SCRIPT.md), publish the video on YouTube and complete [the Devpost draft](DEVPOST.md) with real links. Check [the rules](https://codegeist2026.devpost.com/rules) and [schedule](https://codegeist2026.devpost.com/details/dates) before submitting. The listed deadline is **22 December 2026 at noon Pacific, 23 December at 01:30 IST**. Aim for 22 December at 20:00 IST.

## Code map

| Area | Responsibility |
| --- | --- |
| `manifest.yml`, `src/index.ts` | Jira project page and issue panel, resolver entry point, Rovo agent and four read actions |
| `src/impact.ts`, `ui/Impact.tsx` | Hypothetical duration limits, scope filtering, and links to the affected issues |
| `src/forge.ts`, `src/adf.ts` | Product REST calls, KVS, native comment documents |
| `src/parser.ts`, `src/compare.ts` | Native table parsing, row selection, exact comparisons and content hashes |
| `src/service.ts` | Project links, two simultaneous issue reads, per-scan page reuse, evidence history, previews and write receipts |
| `ui/` | Custom UI, setup templates, local preview and live bridge |
| `tests/` | Domain, service, manifest and browser checks |

## Boundaries

Four issues per project, one explicit link per issue, manual scans. The app supports approved maximum durations and allowed storage regions in native tables. It cannot discover links or interpret arbitrary prose. Unrelated or unreadable sources never count as a passing check. A human still edits the Jira fact. The only product write is a reviewed comment. There is no external backend, model key, billing, scheduled task or issue seeder. See [API notes](API_NOTES.md) for the data contract and remaining delivery limits.
