# DecisionGuard demo · 4 minutes 20 seconds

Record the deployed app on a test site. Prepare the [four fictional records](JUDGES.md) and open Jira, Confluence and DecisionGuard in adjacent tabs. Start with all four issue keys copied and the page ID handy. Keep notifications and credentials off screen. Rehearse the real Rovo tool calls and allow time for consent before recording. If the agent is unavailable, keep the limit preview and omit the agent segment and bonus claim. The [narrated rehearsal](demo/DecisionGuard-preview.mp4) illustrates the story with local fixtures. Record the submission on Forge.

## 0:00–0:25 · Start with the discrepancy

**Show** the approved page and the first Jira description at readable zoom.

**Say** “This team agreed to delete customer exports after 30 days. The ticket about to ship still says 90. Both records look reasonable if you read them separately. Which engineer will notice the extra 60 days before release? DecisionGuard puts that comparison inside the Jira project where the lead reviews delivery.”

## 0:25–0:55 · Make the scope explicit

**Show** the setup tables, then link all four issues at once using their keys, the page URL and DATA-04.

**Say** “I’m linking four tickets to this published decision. DecisionGuard checks the page using my access. I’ll pick DATA-04 and confirm the issue titles before saving. One of those tickets is about database backups. It also says 90 days, so it’s a good test of whether the app compares the right thing.”

## 0:55–1:35 · Walk the evidence

**Show** all four findings, select the backup and missing value, then open the first issue and expand Source rows.

**Say** “Only two comparisons completed. Thirty days meets the maximum. A missing plan needs review. Ninety days on a database backup has a different subject, so we leave it unchecked. Here’s the actionable conflict. The approved row says 30, the implementation row says 90, and the difference is 60 days. I can open either original and see which page version was checked. A lead can make this call without trusting a generated summary.”

## 1:35–2:15 · Predict the change

**Show** Preview limit change. Type 14 days. Highlight the newly affected key. Close the preview, select the first issue, then choose Explain with Rovo. Use the real key and show the agent's tool activity and citations.

**Prompt** “For KEY-1, which other linked issues would newly conflict if the maximum dropped to 14 days? Cite the evidence and state how many you could compare.”

**Say** “Suppose the team is considering a two-week limit. Before changing the source, I can see exactly which ticket would newly conflict. The 30-day plan is the one to watch. Analyst can answer the same question using fresh evidence and the same comparison logic. This is a forecast. The page still says 30 days.”

## 2:15–3:00 · Change the decision while reviewing

**Show** Review correction. Leave it open. In Confluence change the approved maximum from 30 to 14 and publish. Return to the previous preview and confirm. Show the rejection, then rescan.

**Say** “Suppose the decision changes while I’m reviewing the fix. My draft now recommends a limit that’s already obsolete. DecisionGuard rereads the two sources before sending it. The draft is blocked. Here’s the new rule and the change from 30 to 14. Even the ticket that passed a moment ago needs attention now.”

## 3:00–3:40 · Take one reviewed action

**Show** a new preview for the first issue. Point to the target, source links and specific proposal. Post once and open the returned Jira comment.

**Say** “I’ve checked the audience and the exact wording. I’m sending this correction plan as myself. Jira returns a real comment with the sources and a concrete next step. Sending the message hasn’t changed the requirement. The ticket still says 90, so the conflict stays open.”

## 3:40–4:20 · Prove the fix

**Show** editing the first Jira planned value to 14. Save, return to the project and rescan. Hold on the resolved issue and remaining conflict.

**Say** “I’ll update the actual implementation fact and scan again. This ticket now meets the latest decision. The other ticket still needs a change, and the missing fact still needs a person. That’s the point of DecisionGuard. An engineering lead gets a specific discrepancy, the evidence to review it, and a way to prove the correction before release.”

After recording, restore the fictional records for the next run. Use a fresh issue if you need to demonstrate a new comment on identical evidence. Follow the [video and access rules](https://codegeist2026.devpost.com/rules) and publish the final recording publicly on YouTube.
