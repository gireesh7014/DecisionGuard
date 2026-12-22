# DecisionGuard · From deployment to Devpost

Production 2.2.0 and development 2.6.0 are deployed. Start with [the judge installation link](#1-check-the-judge-installation-link). Use your own Atlassian account. Never send your API token, password or one-time codes.

## Production handoff for future releases

The [release evidence](OPEN_ISSUES.md) records the checks. The commands below are for a future release. Only a [Deployer or Admin](https://developer.atlassian.com/platform/forge/contributors/) can deploy to production.

Use the reviewed revision in a clean directory. Confirm `manifest.yml` has app ID `244620ce-cc71-4dd1-96d9-da7642d476be`. On Windows use Node 24.24.0, Forge CLI 16.2.0 and Edge. If the CLI or supported runtime is missing, install the local tools with `npm.cmd install --prefix .tools node@24.24.0 @forge/cli@16.2.0`. Sign in using your own Forge login if needed. Run each command separately and stop on error.

```powershell
npm.cmd ci
.\decisionguard.cmd check
.\decisionguard.cmd browser
.\decisionguard.cmd forge whoami
.\decisionguard.cmd forge install list -e production
.\decisionguard.cmd forge lint -e production
```

Check for existing installations. Production 2.1.0 introduced the persistent project-links schema. If there are legacy writers, follow [MIGRATION.md](MIGRATION.md) before rollout. Review any new version or permission prompt. Once validation passes and the release is authorized, deploy and verify.

```powershell
.\decisionguard.cmd forge deploy -e production --non-interactive
.\decisionguard.cmd forge deploy list -e production
.\decisionguard.cmd forge storage entities indexes list -e production
.\decisionguard.cmd forge install list -e production
```

Record the actual version. Confirm the project-links index is ACTIVE and use the existing installation link for the independent test.

## 1. Check the judge installation link

- [x] Generate a production installation link. The supplied URL matches the DecisionGuard app ID and includes Jira and Confluence.
- [x] Confirm **Sharing with anyone** in [DecisionGuard Distribution](https://developer.atlassian.com/console/myapps/244620ce-cc71-4dd1-96d9-da7642d476be/manage/distribution). The console showed both Jira and Confluence on 22 December. Keep the current link active through judging. Generating a replacement invalidates the earlier link.
- [ ] Have the app admin copy the current link from Distribution. Open it and confirm that the installer names **DecisionGuard** and offers both products.
- [ ] Use **Copy installation link** to paste the entire URL into Devpost. If you need another copy, use the existing link in Distribution. Keep the signed link out of public project files.

## 2. Verify the live workflow

The existing development project already contains the four examples. Preserve it for the [short recording](DEMO_SCRIPT.md). Use the original 30-day setup below only in an empty test project.

- [ ] Open [the existing Jira demo site](https://one-atlas-u5a5m.atlassian.net/jira) and [Confluence](https://one-atlas-u5a5m.atlassian.net/wiki) in two tabs. Check the active development version before recording.
- [ ] Open [the interactive guide](demo/Judge-guide.html) from the project folder in your browser. Start with step 2 on the demo site.
- [ ] In Confluence, choose a test space, create a page, copy the approved table, paste it, publish the page and copy its full URL.
- [ ] In a Jira software project, create the four example issues from the guide. Use **Copy description** for each one. Check that the heading and table pasted correctly. Note the keys Jira assigns.
- [ ] In that project's navigation, open **DecisionGuard (development)**. Grant consent if asked. Click **Link issue**, paste the four keys separated by commas and the page URL. Click **Find decisions**, choose **DATA-04**, then **Save and scan**.
- [ ] Expect one conflict, one **Matches rule**, one needs review and one no match. Select the 90-day ticket and click **Preview limit change**. Enter **14 days**. The 30-day ticket should become an additional projected conflict. The source should still say 30.
- [ ] In the 14-day preview, choose **Explain this proposed change with Rovo**. Check the actual **preview-limit-change** invocation, citations and exclusions. If the control is missing, verify which build is installed.
- [ ] Follow steps 5–8 of [the detailed walkthrough](JUDGES.md#walkthrough) to test the stale draft, a single reviewed comment on a fictional issue, and verification of a manual correction.

- [x] Confirm a hosted transaction and a real Analyst invocation. On 21 December at 18:21:58 UTC, development 2.4.0 logged `preview-limit-change same` after the evaluator opened the 7-day preview. For a new take, run `.\decisionguard.cmd forge logs -e development --since 10m | Select-String 'DecisionGuard Rovo action completed'`. Keep invocation IDs private. Verify citations, the two compared issues and two exclusions on screen.
- [ ] Run the [two-editor test](MIGRATION.md#development-deployment) and record the date, version, role and observed result. In an isolated project use a second authorized tester with Jira access and no access to the decision page. Expect unavailable evidence without cached decision text. Check that blocked writes leave Jira activity unchanged.
- [x] Deploy production 2.2.0 and confirm the project-links index is ACTIVE. Test the installation link separately.

## 3. Confirm access for an outside judge

- [ ] Have another authorized site administrator open the generated installation link on a fresh site with Jira and Confluence. They must install or connect both products. Share the [PDF guide](demo/Judge-guide.pdf). They should use their own test records. An independent installation starts empty.
- [ ] Confirm the admin can find the project page, link a page and get the expected conflict. Keep the app unlicensed and available through judging.

## 4. Record and submit

- [ ] Watch the [local rehearsal](demo/DecisionGuard-preview.mp4) for pacing. Record your own **live Forge workflow** using [DEMO_SCRIPT.md](DEMO_SCRIPT.md). Hide unrelated customer data, account details and notifications. Include real agent activity for Best Agents.
- [ ] Keep the English demo under five minutes. Upload to YouTube, set visibility to **Public**, and verify playback in a signed-out window.
- [ ] Open [Codegeist 2026](https://codegeist2026.devpost.com/), register if necessary and open your submission. Choose **Apps for Software Teams**. Use [DEVPOST.md](DEVPOST.md) for your description. Include the installation link, [public test instructions](https://github.com/gireesh7014/DecisionGuard/blob/main/JUDGES.md) and public video. Reopen the saved entry to check the complete link. Select **Best Agents** if the working agent is demonstrated.
- [ ] Submit and check the confirmation. The [official schedule](https://codegeist2026.devpost.com/details/dates) closes on 22 December 2026 at noon PST, which is **23 December at 1:30 a.m. IST**. Aim to finish by 8 p.m. IST on 22 December. Check the [full rules](https://codegeist2026.devpost.com/rules) before submission.
