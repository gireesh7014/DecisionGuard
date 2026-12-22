# Test DecisionGuard on your site

**Can you spot the ticket a tighter limit would break?** Start with a 30-day Confluence decision and four fictional Jira tickets. Preview 14 days, then publish the change to check the prediction. The first four steps of the [walkthrough](#walkthrough) require no Jira comments. A ticket that meets the approved limit shows **Matches rule**.

Use the installation link supplied with the Devpost entry. To copy all five tables, open the [interactive guide file](demo/Judge-guide.html) on GitHub, select **Download raw file** and open the downloaded file in your browser. You can also use the [two-page PDF](demo/Judge-guide.pdf) or the tables below.

## Quick tour on the updated build

From a new project choose **Explore sample workspace**. From a populated project open **Setup guide** first. Choose **Database backups → Experiment with values**. A 720-hour plan meets the 30-day limit. Change it to 721 hours, select **Preview impact**, then **Simulate correction → Verify correction**. Try **Data residency** to check a region, or **Try a timed review** to compare manual and assisted review. These exercises use fictional data and leave your site unchanged.

To generate your own pair of tables, choose **Set up this example → Customize tables**. For a live test, follow the steps below. In the project view, **Generate release report** refreshes the evidence and lets you copy the result or request a fresh Rovo briefing. Automatic checks run while the dashboard is visible with dialogs closed. Use **Scan issues** for an immediate refresh.

## Prepare a test area

1. A site admin opens the installation link from Devpost, checks the app name **DecisionGuard**, selects a test site and reviews the permissions. Install for **Jira and Confluence on the same site**. If prompted separately, install into Jira first and connect Confluence. A fresh installation starts empty. No external model key or developer account is needed.
2. Use an editable Jira software project and an editable Confluence space for this fictional example. Your test user needs access to both products, permission to browse and edit the test issues, add comments and read the page. Authorize the app when prompted. Rovo needs to be enabled for the agent step.
3. Open **DecisionGuard** from the Jira project navigation. If hidden, look under Apps or More. Open **Setup guide** for copyable native tables. You can also select and copy the rendered tables below. If an editor pastes plain text, create a native table with the same cells. Avoid code blocks and Markdown pipes in product records.

## One fictional decision

Publish a Confluence page titled **Customer data retention** with this seven-column table. Copy the full address including the numeric page ID or use the numeric ID directly. A shortened share link cannot identify the page.

| decisionId | status | subject | attribute | operator | value | unit |
| --- | --- | --- | --- | --- | --- | --- |
| DATA-04 | approved | customer_export | retention | <= | 30 | days |

## Four fictional issues

Create the following Jira issues. In each description use a real **Heading 2** named **Implementation facts** and put one five-column table below it. Use the actual keys Jira assigns. Keep an empty cell for the third planned value.

**Retain customer exports**

| decisionId | subject | attribute | plannedValue | unit |
| --- | --- | --- | --- | --- |
| DATA-04 | customer_export | retention | 90 | days |

**Expire export downloads**

| decisionId | subject | attribute | plannedValue | unit |
| --- | --- | --- | --- | --- |
| DATA-04 | customer_export | retention | 30 | days |

**Clean up temporary exports**

| decisionId | subject | attribute | plannedValue | unit |
| --- | --- | --- | --- | --- |
| DATA-04 | customer_export | retention | | days |

**Archive database backups**

| decisionId | subject | attribute | plannedValue | unit |
| --- | --- | --- | --- | --- |
| DATA-04 | database_backup | retention | 90 | days |

## Walkthrough

1. In the project view choose **Connect existing records** or **Link issue**, paste the four assigned keys separated by commas and the published page URL, then **Find decisions**. Verify all four titles, the page and page version. Choose DATA-04 and **Save and scan**. The individual issue panel accepts one issue.
2. Click **Scan issues**. Expect one conflict, one **Matches rule**, one needs review and one no match. Only two comparisons completed. Select each row and expand **Source rows**. The backup has a different subject. A 30-day plan meets the limit.
3. Select the first issue. Compare the 90-day Jira fact with the 30-day maximum. Follow both source links. Open the DecisionGuard panel from the issue to verify the single-issue view.
4. Select **Preview limit change** and enter 14 days. The 30-day ticket becomes a new projected conflict. Two tickets remain excluded. Confirm the approved limit stays at 30 days. With Rovo enabled, choose **Explain this proposed change with Rovo** inside the preview. Verify the real issue and page citations, one new conflict, one continuing conflict and two excluded issues. Select **Save forecast** if available. This saves one personal prediction for this project. Older versions only offer a preview.
5. **Test stale evidence on fictional data.** Select the 90-day issue and open **Review correction**. In another tab change the Confluence maximum to 14, then publish. If the test project permits comments, confirm the previous draft. Expect a rescan request and no new comment. Otherwise close the draft. Rescan and leave the approved limit at 14. Both export plans now conflict, as predicted.
6. Check **Forecast verified** if you saved the forecast. Expect two predicted conflicts and two actual conflicts, with the 30-day ticket newly affected. Add a paragraph outside the table, publish and rescan. The version changes. The same contradiction remains without a new rule change.
7. **Review and act.** On the first fictional issue review the full text and audience. Select **Post comment** only if this test project may receive the comment. Open the returned link and check its author. The issue facts are unchanged. Rescanning still reports the conflict.
8. Change the first Jira planned value from 90 to **14 days**. Save, return to DecisionGuard and rescan. Expect **Resolved on rescan** for that issue. The 30-day plan still conflicts. The incomplete and unrelated records remain unchecked. The changed Jira fact prevents a fresh verification of the old prediction. Open **Decision history** on the first issue to see the earlier verification and subsequent correction. Use **View unchecked issues** to inspect gaps.
9. **Test access.** In a controlled test space, have an authorized admin restrict the fictional page from a second test user. Scan as that user. Expect **Source unavailable** without cached page text. Restore access and retry.

**Reset the example** by restoring the approved maximum to 30 days and the first Jira plan to 90 days, then rescanning. To test unit conversion at the restored boundary, try 720 hours. The setup guide also has a storage-region example.

## Troubleshooting

- Link edit unconfirmed — choose **View refreshed links**. Check the current mapping before editing again. A competing edit may have won, or the original change may already be visible.

- Installation unavailable — sign in as a site admin and check that the same site has Jira and Confluence. If access is restricted to the developer's organization, ask the app owner to check external sharing.
- No decisions found — publish the current page and verify the native header row, exact field order and full page ID. On Jira, the section name must be an actual heading.
- Source unavailable — check that both products are connected on the same site and the current user may read each source. A 429 response means to wait and retry.
- Comment delivery uncertain — keep the review open and choose **Check delivery**. The original comment can be found even after its source changes. If it cannot be verified, inspect Jira activity for the review ID. Avoid duplicate posts.
- Rovo unavailable — the project scan, evidence, comment review and correction workflow still work independently.
