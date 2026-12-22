# DecisionGuard

**Check Jira implementation plans against approved Confluence decisions before a release.**

A team approves a 30-day retention limit in Confluence. The Jira ticket still says 90 days. DecisionGuard shows the two source rows and the 60-day gap. If the team considers a 14-day limit, it can also see which other ticket would break before anyone edits the decision.

[Run locally](#run-locally) · [Install on a test site](#install-on-a-test-site) · [Judge walkthrough](JUDGES.md) · [Architecture](#architecture) · [Development](#development) · [Troubleshooting](#troubleshooting)

![DecisionGuard project view showing four fictional tickets, a 90-day plan against a 30-day maximum, and two unchecked issues](demo/decision-checks.png)

*Local preview with fictional data.* [Watch the 1 min 55 s walkthrough](demo/DecisionGuard-preview.mp4) · [English captions](demo/DecisionGuard-preview.srt) · [Printable setup guide](demo/Judge-guide.pdf)

## What DecisionGuard checks

DecisionGuard is an Atlassian Forge app for engineering leads and reviewers. Use the **Jira project page** to compare linked issues or the **issue panel** to inspect one ticket. Each issue links to one decision on a published Confluence page.

The local build supports 20 linked issues per project, optional hourly monitoring, PDF downloads and improved recovery after connection failures. The last verified hosted releases (development 2.6.0 and production 2.2.0) still support four issues and only check while open. See the [verification log](OPEN_ISSUES.md).

- **Compare** a planned duration with an approved maximum, or a planned storage region with an approved list.
- **Inspect** the matched rows, source links, page version and reason for each result. Missing values and unrelated subjects stay visible.
- **Preview** a different duration limit against the current scan. The preview leaves Jira, Confluence and scan history unchanged.
- **Save a forecast** on the project page, then rescan after publication. Verification checks which issues conflict as well as the count. A changed plan, missing access or changed scope can prevent verification.
- **Review readiness** using the clickable counts. One confirmed conflict requires action. Any unchecked issues prevent an all-passed result. Readiness applies only to linked Jira plans.
- **View decision history** to trace observed changes to an issue, the current personal forecast and your latest visible confirmed correction.
- **Review** the exact correction comment before posting. DecisionGuard reads the sources again and blocks a draft if the relevant evidence changed.
- **Verify** the correction. Edit the Jira fact yourself and rescan. A passing check can resolve the earlier conflict.

### Explore without configuring a site

Open **Setup guide → Explore sample workspace**. Five fictional scenarios use the live comparison logic. Choose **Experiment with values** to change a rule or plan, preview the result, simulate a correction and verify it. Reset or switch examples to discard the changes. **Set up this example → Customize tables** creates matching editable tables from the original preset. You control publication and linking.

The checks use [structured tables](#create-a-decision-and-link-an-issue) and deterministic comparisons. [Rovo](#ask-decisionguard-analyst) is optional. The app does not discover links, interpret free-form requirements or inspect application code.

### Review a changing plan

- Opening DecisionGuard scans the linked records. With the view visible and idle, it checks on return and every 90 seconds. Repeated focus events are throttled for 10 seconds. Dialogs pause this refresh. A changed source triggers a fresh recorded scan.
- **Background monitoring** is off by default. Once this build is deployed, a Jira project administrator can select **Background monitoring → Enable hourly checks** to check linked records while the dashboard is closed. The next scheduled run reads the linked sources with the app's access. On return, a fresh scan verifies which observations match your current evidence. A matching conflict shows when the monitor first saw it. Use **Turn off monitoring** to stop future checks and remove the saved observation. Changes between checks can be missed. There are no automatic notifications or comments.
- **Preview limit change** shows a map of the proposed duration and its affected issues. Select a ticket to inspect it. Unchecked issues remain outside the projection.
- **Generate release report** refreshes all links and opens a timestamped summary with coverage, corrections and source references. **Download PDF** saves the report across all pages of findings. The browser generates the file locally and omits evidence for unavailable sources. **Copy report** offers manual selection if clipboard access fails. Share reports only with authorized recipients.
- **Brief me with Rovo** uses a fresh project review on connected sites. The briefing may differ from a report if the sources have changed. A passing scan only covers the linked plans.

### Measure a review

In the sample workspace select **Try a timed review**. Compare the same three tasks on two matched sets of fictional plans, once from raw values and once with computed findings. Alternate which mode runs first across testers. Record the order, time per task, total time and correct answers out of three before closing the exercise. Measure installation and setup separately. No trial responses leave the browser. Report the number of testers, errors and individual results alongside any timing comparison. The exercise measures reading and choosing a ticket on preloaded records. It cannot establish production time savings.

## Run locally

Use **Node.js 24** (at least 24.22.1) and npm. [`.nvmrc`](.nvmrc) pins 24.24.0. The local preview runs without an Atlassian account, Forge CLI, API token or `.env` file.

```sh
git clone https://github.com/gireesh7014/DecisionGuard.git
cd DecisionGuard
node --version
npm ci
npm run dev
```

Open the local address printed by Vite. You should see **Local preview · Fictional data** and four linked issues. Changes live in memory. Refresh the page to reset everything, or press Ctrl+C in the terminal to stop the server. On Windows, see the [PowerShell shortcuts](#development) if your shell blocks npm scripts.

Append `?size=20` to the local address to try a full project. Navigate through the four pages of findings, then select **Generate release report → Download PDF** to review all 20 issues. Use **Revoke page access** and rescan to see how unavailable records appear in a fresh report.

To try monitoring locally, select **Background monitoring → Enable hourly checks → Simulate hourly check**. Look for the first observation time in the conflict explanation. Change a sample plan and rescan. The comparison count falls until you simulate the next check. This preview uses browser memory and has no real schedule.

### Try the 14-day scenario

Select **EXP-101**, expand **Source rows**, then choose **Preview limit change** and enter **14 days**.

| Demo issue | Jira plan | Approved 30 days | Proposed 14 days |
| --- | --- | --- | --- |
| EXP-101 · Retain customer exports | 90 days | Conflict | Still exceeds |
| EXP-102 · Expire export downloads | 30 days | Matches rule | **New conflict** |
| EXP-103 · Clean up temporary exports | Missing value | Needs review | Excluded |
| EXP-104 · Archive database backups | 90 days | No match | Excluded |

The result is **one new conflict, two compared, two excluded**. The backup has a different subject, even though its duration matches EXP-101. Only a completed comparison counts as checked.

![Local verification showing two predicted and two actual conflicts after the sample decision changes](demo/forecast-verified.png)

<details>
<summary>View the limit preview and test an outdated comment</summary>

![The 14-day preview shows EXP-102 becoming a new conflict while EXP-101 still exceeds the limit](demo/limit-preview.png)

1. Choose **Save forecast**. Select **EXP-101** and open **Review correction**.
2. Choose **Simulate a changed rule before posting**, then **Simulate comment**. The draft was written for 30 days, so the app asks you to rescan.
3. Select **Rescan**. Look for **Forecast verified** with two predicted and two actual conflicts. Check the new 14-day maximum, review the correction again and simulate the comment. Close the dialog. The conflict stays open.
4. Select **Edit demo sources**, set **Planned days** to `14`, choose **Save Jira fact** and **Rescan**. EXP-101 shows **Resolved on rescan**. EXP-102 still conflicts.
5. Try **Revoke page access** in the demo controls and rescan. All four issues are now unchecked. Use **Reset preview** to start over.

</details>

## Install on a test site

**Judges and evaluators** can use the signed installation link supplied separately for Devpost. The link stays outside this public repository. Use fictional records on a test site. Developers deploying from source can jump to [Forge deployment](#deploy-a-development-build-to-forge).

1. A **site admin** opens the link, confirms **DecisionGuard**, reviews access and installs it for **Jira and Confluence on the same site**. If prompted separately, install into Jira first, then connect Confluence.
2. Open an editable Jira software project. Look for **DecisionGuard** in project navigation, under **Apps** or **More**, and authorize access when prompted. A new installation starts empty.
3. Open **Setup guide** to copy the [example tables](#create-a-decision-and-link-an-issue). Create a Confluence page and a Jira issue, then use **Link issue** to connect them. You need permission to read both sources and **Edit Issues** to manage links.
4. For the full scenario, follow the [four-issue walkthrough](JUDGES.md). To copy tables with formatting, download the [interactive guide](demo/Judge-guide.html) using **Download raw file** on GitHub and open it in a browser.

Jira is the required product in [`manifest.yml`](manifest.yml). Confluence is optional at installation time, but every live decision check needs access to a published Confluence page. You can run comparisons without Rovo or comment permission. See [permissions and privacy](#permissions-and-privacy) before posting.

## Create a decision and link an issue

### 1. Publish the rule in Confluence

Create a page named **Customer data retention**. Insert a native table with these columns in order and publish the page.

| decisionId | status | subject | attribute | operator | value | unit |
| --- | --- | --- | --- | --- | --- | --- |
| DATA-04 | approved | customer_export | retention | <= | 30 | days |

### 2. Add the plan to Jira

In the issue description, create a **Heading 2** named **Implementation facts**. Place this native table below it and save the issue.

| decisionId | subject | attribute | plannedValue | unit |
| --- | --- | --- | --- | --- |
| DATA-04 | customer_export | retention | 90 | days |

### 3. Link and scan

In **DecisionGuard → Link issue**, enter the actual Jira key and the full Confluence page URL or numeric page ID. Select **Find decisions**, confirm the titles and page version, choose `DATA-04` and select **Save and scan**. The local build accepts up to 10 comma-separated keys from one project per batch, up to 20 links in total. Each page displays five findings. Counts, reports and projections use the whole scan. The issue panel accepts its current issue only.

A 90-day plan exceeds the 30-day limit by **60 days**. Select **Review correction** to inspect a draft. On a live site, **Post comment** adds the reviewed text to Jira under your name. Verify the audience first. You can skip the comment, update the Jira value to `30` and select **Scan issues** to verify the fix.

<details>
<summary>Matching rules, accepted values and a storage region example</summary>

- Use one row per decision ID in each source. Keep the header order shown above. Use single-line text cells, no merged cells, and no Markdown code blocks. The parser reads top-level native tables in Atlassian Document Format (ADF).
- The decision must be `approved`. The ID, subject and attribute must match exactly, including case. Use up to 64 characters, starting with a letter or digit, followed by letters, digits, underscores, dots or hyphens.
- For a duration, use `<=` and a nonnegative number with up to nine integer digits and three decimal places. Units are `day`, `days`, `hour` or `hours`. The boundary is inclusive, so 720 hours meets a 30-day maximum.
- For `storage_region`, use `in` with distinct, comma-separated codes. Jira supplies one region. The comparison ignores case and matches whole codes. It checks the team's list without looking up provider availability.

**Confluence**

| decisionId | status | subject | attribute | operator | value | unit |
| --- | --- | --- | --- | --- | --- | --- |
| DATA-05 | approved | customer_export | storage_region | in | eu-west-1,eu-north-1 | region |

**Jira**

| decisionId | subject | attribute | plannedValue | unit |
| --- | --- | --- | --- | --- |
| DATA-05 | customer_export | storage_region | us-east-1 | region |

Link a separate issue to `DATA-05`. The planned region `us-east-1` falls outside the approved list, so the result is **Conflict**.

</details>

## Ask DecisionGuard Analyst

Use **Explain with Rovo** to choose a task. On a conflict, request a draft for review. Ask about the latest change, or use the project view to prioritize linked issues and summarize coverage. The issue panel keeps its menu focused on one record.

In **Preview limit change**, choose **Explain this proposed change with Rovo**. Analyst requests a fresh **preview-limit-change** comparison for the selected issue, proposed maximum and unit. It reports new and continuing conflicts, coverage and citations. If the evidence differs from the displayed scan, rescan. From an issue panel, the preview covers one issue while the agent checks the linked project. The local preview disables this action.

On a site with Rovo enabled, select a linked issue and choose **Explain with Rovo**. Replace `EXP-101` with a real issue key when trying these prompts.

| Example prompt | Read-only action |
| --- | --- |
| “Why does EXP-101 conflict? Cite both source rows.” | `get-decision-evidence` |
| “Which linked issues in the project containing EXP-101 could you check?” | `assess-linked-issues` |
| “Draft a correction for EXP-101.” | `preview-correction` |
| “For EXP-101, which other tickets would conflict at 14 days?” | `preview-limit-change` |

The agent reads fresh evidence with the caller's access. The UI preview uses the timestamped scan already on screen, so rescan before comparing answers. The agent cannot post a comment, change a source or mark a conflict resolved. Check its citations against the original records.

## Architecture

The app uses React, TypeScript and Vite for Forge Custom UI. A Node.js 24 Forge resolver and the Rovo actions share the same comparison service. There is no separate backend, external database or model API key to configure.

```mermaid
flowchart TD
    UI["Jira project page or issue panel"] -->|Forge bridge| Resolver["Forge resolver"]
    Rovo["DecisionGuard Analyst"] -->|Four read actions| Guard["DecisionGuard service"]
    Resolver --> Guard
    Guard -->|Read issue and permissions| Jira["Jira Cloud"]
    Guard -->|Read published page| Confluence["Confluence Cloud"]
    Guard -->|Parse tables and compare values| Rules["Deterministic checks"]
    Guard -->|Versioned project links| Entity[("Forge Custom Entity Store")]
    Guard -->|Findings and posting records| KVS[("Forge KVS")]
    Guard -->|After user confirmation| Comment["Jira comment"]
```

**Scanning.** The service checks project membership, reads up to two issues concurrently and reuses each Confluence page read within a scan. If a source cannot be read, the finding is **Unavailable**. The app withholds previously saved evidence for that source.

**Link edits.** An authorized edit checks the version the reviewer saw. A conditional transaction updates the shared list. A competing edit or an uncertain response triggers a refresh, with no automatic retry. Read the [cutover guide](MIGRATION.md) before upgrading an existing installation.

**Posting.** The service regenerates the draft, checks permissions and reserves an operation ID in Forge storage before posting. A repeat confirmation can return the original receipt. If delivery is uncertain, **Check delivery** checks a known comment or searches up to 100 visible comments by author and the original text fingerprint. A correction to the issue or rule does not invalidate this delivery check. Jira and Forge storage do not share a transaction, so some outcomes require manual inspection.

### Code map

| Path | Responsibility |
| --- | --- |
| [`manifest.yml`](manifest.yml) · [`src/index.ts`](src/index.ts) | Modules, permissions, resolver and Rovo handlers |
| [`ui/main.tsx`](ui/main.tsx) · [`ui/dialogs.tsx`](ui/dialogs.tsx) · [`ui/Impact.tsx`](ui/Impact.tsx) | Findings, source evidence, linking, review and previews |
| [`src/links.ts`](src/links.ts) · [`src/service.ts`](src/service.ts) · [`src/forge.ts`](src/forge.ts) | Access checks, product requests, storage and comment delivery |
| [`src/parser.ts`](src/parser.ts) · [`src/compare.ts`](src/compare.ts) · [`src/impact.ts`](src/impact.ts) | Table parsing, rule evaluation and hypothetical limits |
| [`src/templates.ts`](src/templates.ts) · [`ui/fixtures.ts`](ui/fixtures.ts) | Shared sample rows and fictional project |
| [`vite.config.ts`](vite.config.ts) · [`ui/local.ts`](ui/local.ts) · [`ui/live.ts`](ui/live.ts) | Build-time selection between in-memory data and the Forge bridge |
| [`tests/`](tests/) | Domain checks, simulated product integrations and browser flow |

See [API notes](API_NOTES.md) for REST endpoints, ADF handling, evidence fingerprints and delivery limits.

## Permissions and privacy

Dashboard and Rovo requests use the signed-in user's access through `api.asUser()`. The backend takes identity and project context from Forge. The issue panel restricts requests to the current issue. Only the scheduled worker uses `api.asApp()` to read linked sources in opted-in projects. It cannot post comments, edit records or mark a conflict resolved.

| Requested scope | Use |
| --- | --- |
| `read:jira-work` | Read project and issue details, check permissions and verify comment delivery |
| `read:page:confluence` | Read the selected page, version and decision table |
| `write:jira-work` | Post the confirmed comment as the reviewer, who must have **Add Comments** |
| `storage:app` | Store versioned links as a custom entity, and findings and posting records in Forge KVS |

**Check the Jira audience before posting.** A comment may quote details from a restricted Confluence page. Anyone who can view the comment may see those details.

Stored findings may include titles and source excerpts. Posting records include the reviewer's Atlassian account ID. Unlinking removes the active link and leaves findings and receipts in storage. These records have no automatic expiry while installed. Personal data reporting and erasure handling remain [open work](OPEN_ISSUES.md). Use fictional data for evaluation. Read the [privacy policy](PRIVACY.md) for retention and contact information.

## Development

After `npm ci`, run the following commands from the repository root.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local preview with fictional records |
| `npm run typecheck` | Check TypeScript without emitting files |
| `npm test` | Exercise comparisons, permissions, comment delivery and Forge handlers with simulated responses |
| `npm run build` | Build live Forge Custom UI into `dist/` |
| `npm run build:preview` | Build the fictional preview into `preview/` for local use only |
| `npm run check` | Run type checks, tests and the live UI build in sequence |
| `npm run test:browser` | Start an isolated preview server and run Playwright against an installed browser |

Run **both** `npm run check` and `npm run test:browser` before sharing changes. Browser tests use Microsoft Edge by default, exercise widths from 320 to 1360 pixels and save screenshots in `.artifacts/`. To use installed Chrome, set `BROWSER_CHANNEL=chrome` in your shell. In PowerShell, use `$env:BROWSER_CHANNEL = "chrome"`.

<details>
<summary>Windows shortcuts</summary>

[`decisionguard.cmd`](decisionguard.cmd) looks for a local Node runtime and Forge CLI under `.tools` before using your PATH. The `.tools` directory is ignored by Git. With Node 24 and npm installed, you can use these shortcuts from PowerShell.

```powershell
npm.cmd ci
.\decisionguard.cmd demo
```

Run checks in a separate terminal.

```powershell
.\decisionguard.cmd check
.\decisionguard.cmd browser
```

The launcher also accepts `.\decisionguard.cmd forge` followed by a Forge command. Install the CLI first if you need live deployment.

</details>

### Deploy a development build to Forge

Skip this section for the local preview or an installation via the judge link. Deploying requires a Forge developer account, access to the app registration and permission to install on the chosen test site.

1. Follow [Atlassian's Forge setup guide](https://developer.atlassian.com/platform/forge/getting-started/) to install the CLI and create a scoped token. Enter the token only at the interactive login prompt. This project was tested with Forge CLI 16.2.0.

   ```sh
   npm install -g @forge/cli
   forge login
   forge whoami
   ```

2. **Check the registration.** Contributors to DecisionGuard should keep the existing `app.id`. For a separately authorized, independent copy, run [`forge register`](https://developer.atlassian.com/platform/forge/cli-reference/register/) in a separate checkout. It replaces the manifest ID with a new registration.

3. **Existing projects** must follow the [pause and migration procedure](MIGRATION.md) before the first deployment that changes link storage. For a new installation, build the live UI before [deploying](https://developer.atlassian.com/platform/forge/cli-reference/deploy/). Forge serves `dist/`. Keep `preview/` out of the deployment.

   ```sh
   npm run check
   forge lint -e development
   forge deploy -e development
   forge install list -e development
   ```

4. For a [first installation](https://developer.atlassian.com/platform/forge/cli-reference/install/), replace `your-site.atlassian.net` with the authorized test hostname. Skip products already connected.

   ```sh
   forge install -e development -s your-site.atlassian.net -p Jira
   forge install -e development -s your-site.atlassian.net -p Confluence
   forge install list -e development
   ```

   For an Atlassian [demo development site](https://developer.atlassian.com/platform/forge/provision-a-demo-development-site/), use `forge site provision` and replace `-s your-site.atlassian.net` with `--demo-site`. If an existing installation needs a major version or permission upgrade, use `forge install --upgrade` for that installation.

5. Open **DecisionGuard (development)** in Jira and run the [live walkthrough](JUDGES.md). Local tests simulate product responses. Verify real editor tables, permissions, Rovo actions and comment delivery separately.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| npm reports `EBADENGINE` | Compare `node --version` with the Node version in `npm --versions`. Both should use Node 24.22.1 or later in the 24 line. On Windows, `where.exe node` and `where.exe npm` reveal competing installs. |
| npm warns about React peer dependencies | Some transitive Atlaskit packages request React 18. The app uses React 19. If `npm ci` completes, run `npm run check` and the browser test against the locked versions. |
| Browser test cannot launch | Install Edge or point `BROWSER_CHANNEL` at installed Chrome using `chrome`. |
| The project is empty | A live install starts without sample issues. Create the records and link them. For preloaded examples, run `npm run dev`. |
| No decision found | Publish the page, paste its full same-site URL or numeric ID and check the native table headers. Short share links lack the required page ID. |
| Needs review or no match | Check the Jira heading, approval status, duplicate IDs, blank values, units, subject and attribute. |
| Source unavailable | Confirm access to both records and both products on the same site. After a rate limit, wait before retrying. |
| Draft blocked or delivery uncertain | Rescan changed evidence and review a new draft. For uncertain delivery, select **Check delivery** and inspect Jira activity for the review ID before taking further action. |

## Project status and support

DecisionGuard is a **Codegeist 2026 evaluation build** for software teams. **Production 2.2.0** and **development 2.6.0** use the same application code, including the impact map, automatic checks, interactive examples and release reports. An independent installation through the judge link still needs verification. See the [release evidence and deployment history](OPEN_ISSUES.md). The linked video is a local rehearsal.

- **Evaluation** · [Judge guide](JUDGES.md) · [Release review](RELEASE_REVIEW.md) · [Open checks and limitations](OPEN_ISSUES.md)
- **Submission** · [Maintainer checklist](START_HERE.md) · [Recording script](DEMO_SCRIPT.md) · [Devpost draft](DEVPOST.md)

### Contributing

[Open an issue](https://github.com/gireesh7014/DecisionGuard/issues) with fictional reproduction steps, expected and actual results, and your environment. Keep tokens, signed installation links and private records out of public reports. For sensitive questions, use the support contact on the installation page.

Keep changes focused, add a regression test where appropriate and include verification steps in your pull request. Leave the shared Forge app ID unchanged.

### License and terms

Gireesh Mishra maintains DecisionGuard. See the [evaluation terms](TERMS.md) and [privacy policy](PRIVACY.md). The repository has no separate open-source license file.
