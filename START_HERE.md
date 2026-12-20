# DecisionGuard · From deployment to Devpost

Production is already deployed. You only need your normal browser for these steps. Use the Atlassian account that registered DecisionGuard. Never send your API token, password or one-time codes.

## 1. Get the judge installation link

- [ ] Open [DecisionGuard Distribution](https://developer.atlassian.com/console/myapps/244620ce-cc71-4dd1-96d9-da7642d476be/manage/distribution). If you land on the app list, choose **DecisionGuard → Distribution**.
- [ ] Find **Distribution controls**, click **Edit**, then choose **Sharing**. The organization-only option prevents outside judges from installing.
- [ ] Complete the fields on the form. Use **DecisionGuard** for the name, your actual developer or team name, and a contact address you monitor if requested. Only enter URLs you control and that actually work.
- [ ] Click **Save changes**. Choose **Jira** and **Confluence** for the installation link. Copy the generated installation link. Keep sharing enabled through judging.
- [ ] Open that link in a normal browser. Look for the installation screen with the correct app name. The owner console and demo site URLs serve other purposes. The link that belongs in Devpost is the one copied from Distribution.

Suggested short description

> Compare Jira plans with approved Confluence decisions and preview which tickets a changed limit would affect.

If the form or buttons differ, capture the screen with any personal details hidden. [Atlassian’s sharing guide](https://developer.atlassian.com/platform/forge/distribute-your-apps/#start-sharing-your-app) describes the process.

## 2. Run a real test

- [ ] Open [the existing Jira demo site](https://one-atlas-u5a5m.atlassian.net/jira) and [Confluence](https://one-atlas-u5a5m.atlassian.net/wiki) in two tabs. The development build is already installed there.
- [ ] Open [the interactive guide](demo/Judge-guide.html) from the project folder in your browser. Start with step 2 on the demo site.
- [ ] In Confluence, choose a test space, create a page, copy the approved table, paste it, publish the page and copy its full URL.
- [ ] In a Jira software project, create the four example issues from the guide. Use **Copy description** for each one. Check that the heading and table pasted correctly. Note the keys Jira assigns.
- [ ] In that project's navigation, open **DecisionGuard (development)**. Grant consent if asked. Click **Link issue**, paste the four keys separated by commas and the page URL. Click **Find decisions**, choose **DATA-04**, then **Save and scan**.
- [ ] Expect one conflict, one within limit, one needs review and one no match. Select the 90-day ticket and click **Preview limit change**. Enter **14 days**. The 30-day ticket should become an additional projected conflict. The source should still say 30.
- [ ] Choose **Explain with Rovo**. Ask “For KEY-1, which other linked tickets would newly conflict if we approved a 14-day limit?” Use your actual first key. Verify that the agent uses its tool and cites the correct page and issue.
- [ ] Follow steps 5–8 of [the detailed walkthrough](JUDGES.md#walkthrough) to test the stale draft, a single reviewed comment on a fictional issue, and verification of a manual correction.

## 3. Confirm access for an outside judge

- [ ] Have another authorized site administrator open the generated installation link on a fresh site with Jira and Confluence. They must install or connect both products. Share the [PDF guide](demo/Judge-guide.pdf). They should use their own test records. An independent installation starts empty.
- [ ] Confirm the admin can find the project page, link a page and get the expected conflict. Keep the app unlicensed and available through judging.

## 4. Record and submit

- [ ] Watch the [local rehearsal](demo/DecisionGuard-preview.mp4) for pacing. Record your own **live Forge workflow** using [DEMO_SCRIPT.md](DEMO_SCRIPT.md). Hide unrelated customer data, account details and notifications. Include real agent activity for Best Agents.
- [ ] Keep the English demo under five minutes. Upload to YouTube, set visibility to **Public**, and verify playback in a signed-out window.
- [ ] Open [Codegeist 2026](https://codegeist2026.devpost.com/), register if necessary and open your submission. Choose **Apps for Software Teams**. Use [DEVPOST.md](DEVPOST.md) for your description. Include the generated installation link, accessible test instructions, and public video. Select **Best Agents** if the working agent is demonstrated.
- [ ] Submit and check the confirmation. The [official schedule](https://codegeist2026.devpost.com/details/dates) closes on 22 December 2026 at noon PST, which is **23 December at 1:30 a.m. IST**. Aim to finish by 8 p.m. IST on 22 December. Check the [full rules](https://codegeist2026.devpost.com/rules) before submission.
