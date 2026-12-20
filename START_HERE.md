# DecisionGuard · From deployment to Devpost

Development 2.3.0 is ready for the live checks below. Production 2.0.0 predates the changes. Review the [release evidence](OPEN_ISSUES.md) and [storage cutover](MIGRATION.md) before upgrading production. Use the Atlassian account that registered DecisionGuard. Never send your API token, password or one-time codes.

## 1. Check the judge installation link

- [x] Generate a production installation link. The supplied URL matches the DecisionGuard app ID and includes Jira and Confluence.
- [ ] In the owner's local checkout, open `.artifacts/Devpost/Open-Devpost.html` in a browser. Select **Open installer** and sign in normally. Confirm that the installation screen names **DecisionGuard** and offers both products. The local package is excluded from Git.
- [ ] Confirm **Sharing** in [DecisionGuard Distribution](https://developer.atlassian.com/console/myapps/244620ce-cc71-4dd1-96d9-da7642d476be/manage/distribution). The organization-only option prevents outside judges from installing. Keep the current link active through judging. Generating a replacement invalidates the earlier link. See [Atlassian's sharing guide](https://developer.atlassian.com/platform/forge/distribute-your-apps/#start-sharing-your-app).
- [ ] Use **Copy installation link** to paste the entire URL into Devpost. If you need another copy, use the existing link in Distribution. Keep the signed link out of public project files.

## 2. Run a real test

- [ ] Open [the existing Jira demo site](https://one-atlas-u5a5m.atlassian.net/jira) and [Confluence](https://one-atlas-u5a5m.atlassian.net/wiki) in two tabs. Check the active development version before recording.
- [ ] Open [the interactive guide](demo/Judge-guide.html) from the project folder in your browser. Start with step 2 on the demo site.
- [ ] In Confluence, choose a test space, create a page, copy the approved table, paste it, publish the page and copy its full URL.
- [ ] In a Jira software project, create the four example issues from the guide. Use **Copy description** for each one. Check that the heading and table pasted correctly. Note the keys Jira assigns.
- [ ] In that project's navigation, open **DecisionGuard (development)**. Grant consent if asked. Click **Link issue**, paste the four keys separated by commas and the page URL. Click **Find decisions**, choose **DATA-04**, then **Save and scan**.
- [ ] Expect one conflict, one **Matches rule**, one needs review and one no match. Select the 90-day ticket and click **Preview limit change**. Enter **14 days**. The 30-day ticket should become an additional projected conflict. The source should still say 30.
- [ ] In the 14-day preview, choose **Explain this proposed change with Rovo**. Check the actual **preview-limit-change** invocation, citations and exclusions. If the control is missing, verify which build is installed.
- [ ] Follow steps 5–8 of [the detailed walkthrough](JUDGES.md#walkthrough) to test the stale draft, a single reviewed comment on a fictional issue, and verification of a manual correction.

- [ ] Verify a committed transaction in development logs. Run the [two-editor test](MIGRATION.md#development-deployment) and record the date, version, role and observed result. Check consent with a second authorized account.
- [ ] Once development checks pass, obtain production release authorization and follow the same migration procedure. The existing installation link serves the production build.

## 3. Confirm access for an outside judge

- [ ] Have another authorized site administrator open the generated installation link on a fresh site with Jira and Confluence. They must install or connect both products. Share the [PDF guide](demo/Judge-guide.pdf). They should use their own test records. An independent installation starts empty.
- [ ] Confirm the admin can find the project page, link a page and get the expected conflict. Keep the app unlicensed and available through judging.

## 4. Record and submit

- [ ] Watch the [local rehearsal](demo/DecisionGuard-preview.mp4) for pacing. Record your own **live Forge workflow** using [DEMO_SCRIPT.md](DEMO_SCRIPT.md). Hide unrelated customer data, account details and notifications. Include real agent activity for Best Agents.
- [ ] Keep the English demo under five minutes. Upload to YouTube, set visibility to **Public**, and verify playback in a signed-out window.
- [ ] Open [Codegeist 2026](https://codegeist2026.devpost.com/), register if necessary and open your submission. Choose **Apps for Software Teams**. Use [DEVPOST.md](DEVPOST.md) for your description. Include the installation link, [public test instructions](https://github.com/gireesh7014/DecisionGuard/blob/main/JUDGES.md) and public video. Reopen the saved entry to check the complete link. Select **Best Agents** if the working agent is demonstrated.
- [ ] Submit and check the confirmation. The [official schedule](https://codegeist2026.devpost.com/details/dates) closes on 22 December 2026 at noon PST, which is **23 December at 1:30 a.m. IST**. Aim to finish by 8 p.m. IST on 22 December. Check the [full rules](https://codegeist2026.devpost.com/rules) before submission.
