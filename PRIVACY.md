# DecisionGuard privacy policy

Effective 20 December 2026

Gireesh Mishra maintains DecisionGuard, a Forge app for comparing Jira work with decisions recorded in Confluence. This policy covers the Codegeist 2026 evaluation version. Please use fictional issues, pages and prompts in a test site.

## What the app reads and why

Interactive checks use the signed-in user's permissions to read the Jira project, selected issues and linked Confluence pages. DecisionGuard processes issue summaries and descriptions, page titles and bodies, record identifiers, links, timestamps and page versions to compare structured entries and show the evidence behind each finding.

Where available, hourly monitoring is off by default. A Jira project administrator can enable it for linked issues and decisions. The scheduled worker reads those records with the app's permissions while the dashboard is closed. Those permissions can differ from yours. The dashboard verifies each comparison with your current source access before showing a matching observation. The worker does not post comments or edit Jira or Confluence.

To verify delivery, DecisionGuard reads a known comment or checks up to 100 recent comments visible to you. It compares the author account ID and a fingerprint of the comment text to the original posting record.

While the dashboard is open and visible, DecisionGuard rechecks linked sources periodically and on return. Changes can trigger a recorded scan with your current access. Release reports can include source links and decision values. Copy reports only to authorized recipients. Sample edits and timed exercise results stay in the browser until the exercise is closed or reset.

## What the app saves

DecisionGuard uses Atlassian Forge storage for each installation. It saves the following data.

- **Monitoring** stores a project setting and the latest observation with its link version, comparison fingerprints and timestamps. The worker may store a project ID to resume a delayed batch. The observation contains no document text, titles or source URLs. Each completed run replaces the previous observation. Turning monitoring off removes the setting and observation. An overlapping check from an earlier activation cannot be displayed after reactivation.

- **Links** connect a Jira issue ID to a Confluence page ID and a decision ID in a project. The app versions the shared list so concurrent edits cannot silently overwrite each other. Upgraded projects may retain an earlier list as a migration backup.
- **Findings** can include issue keys, titles, source URLs, headings, table cells and excerpts, compared values, version and time information, results, reasons, content hashes and change or resolution status. Source text can contain personal information.
- **Decision history** retains up to 12 observed changes per linked check. The app checks current source access before showing historical values. A personal marker for your most recent confirmed comment on a check contains its ID, text fingerprint and observation time. The app verifies comment visibility before displaying that event.
- **Forecasts** are optional. The app uses a hash of your account ID to scope one saved forecast per project, including the decision ID, issue keys, counts, proposed and current maximums, timestamps and fingerprints for comparison. You can remove or replace it. Removing a forecast also removes its verification marker. Sample workspace records are fictional and are evaluated in your browser.
- **Posting records** include an operation identifier, the posting user's Atlassian account ID and the Jira comment ID when available. They help avoid repeat posts. The current version also saves the issue ID and fingerprints of the evidence and approved comment. Earlier versions used a temporary account ID to coordinate link edits.

The app uses Atlassian services for these features. It has no separate developer-operated database, advertising integration or third-party analytics integration.

## Who can see the information

DecisionGuard checks source access when retrieving evidence. If you use the optional DecisionGuard Analyst, Atlassian Rovo processes your prompts and the results returned by the app, which can include issue keys, excerpts, proposed changes and source links. The agent cannot post comments.

When you open Analyst from a limit preview, the prompt includes a short comparison reference. The app logs the completed action name and comparison state in Forge for troubleshooting. This log message omits prompts, page and issue identifiers, source content and account details.

**Review the Jira audience before posting.** When you confirm a comment, the app posts it to Jira as you. Anyone who can view that comment may see details copied from Confluence, even if they cannot open the original page. Leave out information that the Jira audience should not see.

## How long records stay

Saved links, findings and posting records have no automatic expiry while the app is installed. A later recorded check can update the previous finding. Unlinking an issue removes the active link. It leaves earlier findings, posting records and any migration backup in storage.

After uninstall, Atlassian manages retained app data under its [Forge storage lifecycle](https://developer.atlassian.com/platform/forge/storage-reference/hosted-storage-data-lifecycle/). Posted comments remain in Jira and must be edited or deleted there by someone with the required permissions.

## Your choices and privacy requests

You can skip Rovo, decline to post a comment or stop using the app. To correct source content, update the original Jira issue or Confluence page and run the check again. Your site administrator can uninstall the app.

To ask about access, correction or deletion of stored app data, use the **Customer support contact** on the DecisionGuard installation page or ask your site administrator to contact the maintainer. Include only the site address and record identifiers needed to locate the data. Please keep private requests out of public GitHub issues. Never send passwords or API tokens.
