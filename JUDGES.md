# Test DecisionGuard on your site

Use the production installation link supplied in the Devpost entry. Open the [standalone guide](demo/Judge-guide.html) locally for one-click copying of the page table and four issue descriptions, or use the [printable version](demo/Judge-guide.pdf). The examples use fictional data.

## Prepare a test area

1. A site admin opens the installation link, chooses a Jira Cloud site with Confluence, reviews the requested permissions and installs DecisionGuard. Choose both products. If prompted separately, install into Jira first and connect Confluence on that same site.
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

1. In the project view choose **Link issue**, paste the four assigned keys separated by commas and the published page URL, then **Find decisions**. Verify all four titles, the page and page version. Choose DATA-04 and **Save and scan**. The individual issue panel accepts one issue.
2. Click **Scan issues**. Expect one conflict, one within limit, one needs review and one no match. Only two comparisons completed. Select each row and expand **Source rows**. The backup has a different subject. A 30-day plan meets the limit.
3. Select the first issue. Compare the 90-day Jira fact with the 30-day maximum. Follow both source links. Open the DecisionGuard panel from the issue to verify the single-issue view.
4. Select **Preview limit change** and enter 14 days. The 30-day ticket becomes a new projected conflict. Two tickets remain excluded. Close the preview and confirm that the approved maximum is unchanged. Where enabled, choose **Explain with Rovo**. Ask DecisionGuard Analyst “Which issues linked to this decision would newly conflict at 14 days?” Include the first key. Verify the projected issue, coverage, citations and tool activity. The agent never posts.
5. **Test stale evidence.** Open **Review correction**. In another tab change the Confluence maximum to 14, then publish. Confirm the previous draft. Expect a rescan request and no new comment. Rescan and inspect the changed maximum. Restore 30 and rescan.
6. **Test a harmless edit.** Add a paragraph outside the table, publish and rescan. The version changes. The same contradiction remains without a new rule change.
7. **Review and act.** On the first fictional issue review the full text and audience. Select **Post comment** only if this test project may receive the comment. Open the returned link and check its author. The issue facts are unchanged. Rescanning still reports the conflict.
8. Edit the first Jira fact to 30 days yourself. Save, return to DecisionGuard and rescan. Expect **Resolved on rescan**. The incomplete and unrelated records remain unchecked.
9. **Test access.** In a controlled test space, have an authorized admin restrict the fictional page from a second test user. Scan as that user. Expect **Source unavailable** without cached page text. Restore access and retry.

Optional variation · use 720 hours to test boundary conversion. The setup guide also has a storage-region example. Change the allowed list and rescan to check that the result follows the source.

## Troubleshooting

- No decisions found — publish the current page and verify the native header row, exact field order and full page ID. On Jira, the section name must be an actual heading.
- Source unavailable — check that both products are connected on the same site and the current user may read each source. A 429 response means to wait and retry.
- Comment delivery uncertain — choose **Check delivery** and inspect the issue activity for the review ID. Avoid manual duplicate posts.
- Rovo unavailable — the project scan, evidence, comment review and correction workflow still work independently.
