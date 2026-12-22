# DecisionGuard demo

## Record the existing site without resetting it · 2 minutes 40 seconds

Use this take on the current development project. Keep the existing comment, published page and Jira facts intact. Check the live values before recording. Show the actual response and skip any claim you cannot demonstrate. Keep the signed installer, personal account details and other tabs out of frame.

| Time | On screen | Suggested narration |
| --- | --- | --- |
| 0:00–0:25 | Open EXP-2 and the published DATA-04 table in Confluence v2. | “Our team tightened customer export retention to 14 days. This Jira plan still promises 30. How do we find the other tickets affected before release?” |
| 0:25–0:55 | Scan the project, select EXP-2, expand Source rows. Point to the 16-day gap. | “DecisionGuard reads the two tables with my access. Two of four linked issues have comparable facts. One plan exceeds the limit by 16 days. The missing duration needs review, and the database backup belongs to a different subject.” |
| 0:55–1:25 | Select EXP-2, preview **7 days**. Show EXP-1 as new and EXP-2 as continuing. | “What if we tightened it again? The preview finds one more conflict. EXP-1 would become a problem, EXP-2 already is, and two issues are excluded. Our approved decision is still 14 days.” |
| 1:25–1:55 | Open Rovo from that preview. Show the tool activity and clickable citations if available. | “DecisionGuard Analyst checks the latest sources and explains who would be affected. If someone changes the evidence in the meantime we need a fresh scan.” |
| 1:55–2:15 | Close the preview. Open Review correction for EXP-2, point to the approved 14 days, then Cancel. | “The proposed seven days never enters this correction. I decide whether to share this comment. The app checks the sources again before posting.” |
| 2:15–2:40 | Show the existing EXP-1 Jira comment, its current 14-day fact and the matching scan side by side. | “Here’s an earlier review. The plan was 90 days. We corrected the Jira fact to 14 and verified it on rescan. One ticket now matches and the other stays open. That’s a focused release review, right inside Jira.” |

Suggested YouTube title **DecisionGuard | Preview a decision change and verify a fix in Jira**. Suggested description “A live walkthrough of DecisionGuard for Codegeist 2026. We compare a published Confluence rule with Jira plans, preview the impact of a tighter limit and verify a corrected plan using fictional records.”

### Optional closing shot · 20 seconds

Open **Generate release report** after correcting the ticket. Point to the two unchecked issues and the remaining action. Say “This report shows what we can verify and what still needs someone to look at it.” If you want to demonstrate **Brief me with Rovo**, wait for the actual response and check the source citations before recording. Keep any signed installation link off screen.

## Alternative take in an isolated project · 4 minutes 20 seconds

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

## 1:35–2:15 · Predict the change with DecisionGuard Analyst

**Show** Select the first ticket and open **Preview limit change**. Enter 14 days. Hold on the newly affected key. Choose **Explain this proposed change with Rovo** in the dialog. Show the real **preview-limit-change** invocation, source links and the answer. Choose **Save forecast**.

**Say** “The team is considering two weeks. Our 30-day ticket would become a second conflict. I can ask Analyst to check that proposal against the latest sources. Here are the two tickets it compared, the one new conflict and the two exclusions. The approved page still says 30 days.”

**Recording check** If the sources changed, rescan and explain the difference. If the agent cannot run, show only the preview, drop the tool narration and leave the bonus unclaimed. Never substitute simulated chat for a tool invocation.

## 2:15–3:00 · Change the decision while reviewing

**Show** Open Review correction. Leave it open. In Confluence change the approved maximum from 30 to 14 and publish. Return to the previous draft and confirm. Show the rejection, then rescan. Pause on **Forecast verified**, with two predicted conflicts, two actual conflicts and two exclusions.

**Say** “Suppose the decision changes while I’m reviewing the fix. My draft now recommends a limit that’s already obsolete. DecisionGuard rereads the two sources before sending it. The draft is blocked. Here’s the new rule and the change from 30 to 14. Even the ticket that passed a moment ago needs attention now.”

## 3:00–3:40 · Take one reviewed action

**Show** a new preview for the first issue. Point to the target, source links and specific proposal. Post once and open the returned Jira comment.

**Say** “I’ve checked the audience and the exact wording. I’m sending this correction plan as myself. Jira returns a real comment with the sources and a concrete next step. Sending the message hasn’t changed the requirement. The ticket still says 90, so the conflict stays open.”

## 3:40–4:20 · Prove the fix

**Show** editing the first Jira planned value to 14. Save, return to the project and rescan. Hold on the resolved issue and remaining conflict.

**Say** “I’ll update the actual implementation fact and scan again. This ticket now meets the latest decision. The other ticket still needs a change, and the missing fact still needs a person. That’s the point of DecisionGuard. An engineering lead gets a specific discrepancy, the evidence to review it, and a way to prove the correction before release.”

After recording, restore the fictional records for the next run. Use a fresh issue if you need to demonstrate a new comment on identical evidence. Follow the [video and access rules](https://codegeist2026.devpost.com/rules) and publish the final recording publicly on YouTube.
