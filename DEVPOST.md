# DecisionGuard

**Tagline** · See which Jira tickets a decision will break before you publish it. Verify the fix before you ship.

**Category** · Apps for Software Teams

**Target bonus** · Best Agents, pending a recorded live action.

**Submission status** · Draft. The production installation link has been generated for Jira and Confluence. The description below targets development 2.3.0. Verify the new workflow on the demo site, release it to production with approval, test an independent installation and record a public YouTube demo before submission. The project description runs from Inspiration through Scope and impact.

## Judge access

Use the signed URL in the Devpost installation field. Keep it separate from the public project description. Provide the following setup instructions to the judges.

> A site admin installs DecisionGuard for Jira and Confluence on one test site. Open DecisionGuard in a Jira software project and authorize access. Follow the [sample tables and walkthrough](https://github.com/gireesh7014/DecisionGuard/blob/main/JUDGES.md) to create a fictional Confluence page and four issues. Link all four to DATA-04. Expect one conflict, one pass and two unchecked issues. Preview a 14-day limit to find the second conflict. Choose Explain this proposed change with Rovo to check the prediction against fresh sources where available. Posting a test comment is optional. No external API key is needed.

## Inspiration

A team reduces customer export retention to 30 days in Confluence. The Jira implementation ticket still says 90. Both records can look correct in isolation. A lead preparing a release needs to see the difference, decide what to change and verify that the ticket caught up.

## What it does

DecisionGuard brings a focused decision review into Jira. Link an issue to an approved Confluence decision, scan the project, and see the exact rule next to the planned value. A 90-day plan against a 30-day maximum shows a 60-day gap. A backup with the same duration stays outside that check. Missing values stay visible.

The lead can also ask what would happen if the limit dropped to 14 days. The preview identifies a second ticket that would newly conflict. Nothing is published. When the decision does change, the team can compare the forecast to the next scan.

DecisionGuard shows the complete Jira comment before posting. If the evidence changes during review, it blocks the draft. A human updates the Jira fact and a fresh comparison verifies the correction.

## How we built it

Forge hosts the Jira project page, issue panel, TypeScript resolvers and Rovo agent. Conditional updates protect shared links in the Custom Entity Store. Forge KVS holds findings and posting records. React Custom UI presents the evidence. Jira and Confluence reads run with the caller’s access. The service parses native tables, matches an explicit decision ID, subject and attribute, normalizes hours and days, and checks permitted storage regions. The comparison is deterministic. No external inference service is required.

## The hard part

The difficult case is a moving target. A page version can change because someone fixed a typo. A policy change can make a draft obsolete. We track the relevant rows independently of the version, reread the sources before commenting, and reserve the operation before sending it. When delivery is uncertain, the app checks visible Jira comments against the original author and a fingerprint of the approved text. That works even when someone has corrected the ticket in the meantime. A comment alone cannot close the finding.

## Scope and impact

The initial audience is an engineering lead checking up to four high-risk tickets before release. In the fictional walkthrough, one contradiction warrants a correction, one check passes, and two issues remain unchecked. The reviewer can see the limits of the result. A future pilot could measure the time to verify a changed rule and the number of stale implementation facts caught before release.

## Optional Best Agents write-up

Include this section and select **Best Agents** only after recording a successful live tool invocation.

DecisionGuard Analyst is a Forge `rovo:agent` with four read-only tools. It can fetch evidence, assess linked issues, preview a correction or forecast which tickets would conflict under a proposed limit. It uses the same user-authorized service as the Jira UI and is instructed to cite the issue and page, explain gaps and separate proposed changes from approved decisions. The impact dialog sends the proposed maximum, unit, issue key and a reference to the displayed comparison. Analyst calls preview-limit-change using fresh sources. The tool distinguishes new conflicts from continuing ones, reports excluded issues and flags differences from the displayed comparison. Comment approval remains in Jira.

## Submission checklist

- Test the production link as a non-contributor admin on another authorized site. Verify that the saved installation URL still includes both products. Include the [setup instructions](JUDGES.md) with the entry.
- Record actual Jira, Confluence and verified agent interactions using the [script](DEMO_SCRIPT.md). Keep the public YouTube video under five minutes.
- Confirm the project, category, optional bonus evidence, team information, rights and required fields against the [official rules](https://codegeist2026.devpost.com/rules). Submit through [Devpost](https://codegeist2026.devpost.com/) before the deadline. Maintain installation access through judging.
