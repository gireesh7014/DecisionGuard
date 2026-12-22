# DecisionGuard

**Tagline** · Preview which Jira plans a Confluence decision would change, then verify the fix before release.

**Category** · Apps for Software Teams

**Target bonus** · Best Agents. Development 2.4.0 logged a successful live preview action. Include that workflow in the public recording.

**Submission status** · Draft. Use the sections from Inspiration through Scope and impact after checking the production version. The team still needs to verify judge access and supply the public video.

**Forge app ID** · `244620ce-cc71-4dd1-96d9-da7642d476be`

**Category fit** · Engineering leads and developers use DecisionGuard during release review to check Jira implementation plans against decisions their team has approved in Confluence.

**Built with** · Atlassian Forge, Jira, Confluence, Rovo, Custom UI, React, TypeScript, Node.js, Forge KVS and Custom Entity Store.

**AI tools disclosure for team review** · We used OpenAI Codex and ChatGPT for development, test coverage, troubleshooting and submission preparation. DecisionGuard uses Atlassian Rovo for optional explanations. The comparison engine applies explicit rules in TypeScript. Confirm the full tool list and project start date with all contributors before entering them.

## Judge access

Use the signed URL in the Devpost installation field. Keep it separate from the public project description. Provide the following setup instructions to the judges.

> A site admin installs DecisionGuard for Jira and Confluence on one test site. Open DecisionGuard in a Jira software project and authorize access. Follow the [sample tables and walkthrough](https://github.com/gireesh7014/DecisionGuard/blob/main/JUDGES.md) to create a fictional Confluence page and four issues. Link all four to DATA-04. Expect one conflict, one pass and two unchecked issues. Preview a 14-day limit to find the second conflict. Choose Explain this proposed change with Rovo to check the prediction against fresh sources where available. Posting a test comment is optional. No external API key is needed.

## Inspiration

A team reduces customer export retention to 30 days in Confluence. The Jira implementation ticket still says 90. Both records can look correct in isolation. A lead preparing a release needs to see the difference, decide what to change and verify that the ticket caught up.

## What it does

DecisionGuard brings a focused decision review into Jira. Link an issue to an approved Confluence decision, scan the project, and see the exact rule next to the planned value. A 90-day plan against a 30-day maximum shows a 60-day gap. A backup with the same duration stays outside that check. Missing values stay visible.

The lead can also ask what would happen if the limit dropped to 14 days. The preview identifies a second ticket that would newly conflict. Nothing is published. A reviewer can save the forecast. When the new limit is published, the next scan checks whether the same tickets actually conflict. If Jira plans or access have changed, DecisionGuard explains why the comparison is inconclusive.

The open dashboard checks for updates on return and every 90 seconds while visible and idle. A proposed limit maps to individual tickets, including those we could not compare. The release report puts conflicts first and links back to the evidence. Rovo can recheck the sources for a fresh briefing. A guided form builds matching Jira and Confluence tables. Five fictional examples let reviewers change values, test a correction and compare manual and assisted review times without editing site data.

DecisionGuard shows the complete Jira comment before posting. If the evidence changes during review, it blocks the draft. A human updates the Jira fact and a fresh comparison verifies the correction.

## How we built it

Forge hosts the Jira project page, issue panel, TypeScript resolvers and Rovo agent. Conditional updates protect shared links in the Custom Entity Store. Forge KVS holds findings and posting records. React Custom UI presents the evidence. Jira and Confluence reads run with the caller’s access. The service parses native tables, matches an explicit decision ID, subject and attribute, normalizes hours and days, and checks permitted storage regions. The comparison is deterministic. No external inference service is required.

## The hard part

The difficult case is a moving target. A page version can change because someone fixed a typo. A policy change can make a draft obsolete. We track the relevant rows independently of the version, reread the sources before commenting, and reserve the operation before sending it. When delivery is uncertain, the app checks visible Jira comments against the original author and a fingerprint of the approved text. That works even when someone has corrected the ticket in the meantime. A comment alone cannot close the finding.

## Scope and impact

In our Jira and Confluence development site we tested four fictional tickets. Two had comparable facts. The preview predicted that tightening the limit from 30 to 14 days would raise conflicts from one to two. We published the change and the next scan found exactly those two conflicts. DecisionGuard blocked the old correction draft. After we updated the 90-day Jira fact to 14 days, the rescan verified that correction and kept the other conflict open.

In a separate local regression test we generated 30 policy changes, each with one plan an hour above the proposed limit and one an hour below. In all 30 cases the forecast identified the exact ticket that conflicted on rescan. The missing value and unrelated subject stayed excluded each time. These synthetic checks measure consistency between documented plans and rules. A release owner still needs to verify the running system. We have not measured time savings with human reviewers.

## Optional Best Agents write-up

Include this section and select **Best Agents** only after recording a successful live tool invocation.

DecisionGuard Analyst is a Forge `rovo:agent` with four read-only tools. It can fetch evidence, assess linked issues, preview a correction or forecast which tickets would conflict under a proposed limit. It uses the same user-authorized service as the Jira UI and is instructed to cite the issue and page, explain gaps and separate proposed changes from approved decisions. The impact dialog sends the proposed maximum, unit, issue key and a reference to the displayed comparison. Analyst calls preview-limit-change using fresh sources. The tool distinguishes new conflicts from continuing ones, reports excluded issues and flags differences from the displayed comparison. Comment approval remains in Jira.

## Submission checklist

- Test the production link as a non-contributor admin on another authorized site. Verify that the saved installation URL still includes both products. Include the [setup instructions](JUDGES.md) with the entry.
- Record actual Jira, Confluence and verified agent interactions using the [script](DEMO_SCRIPT.md). Keep the public YouTube video under five minutes.
- Confirm the project, category, optional bonus evidence, team information, rights and required fields against the [official rules](https://codegeist2026.devpost.com/rules). Submit through [Devpost](https://codegeist2026.devpost.com/) before the deadline. Maintain installation access through judging.
