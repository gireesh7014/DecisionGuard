# Release status · 19 December 2026

**Deployed to development.** Forge registered DecisionGuard in its own Developer Space and deployed version 2.0.0. The development installation is current on the owner's demo site. Production, external sharing, a public video and submission remain pending.

## Verified on Windows

| Check | Result |
| --- | --- |
| Project-local Node 24.24.0 and Forge CLI 16.2.0 | Installed. System Node 22.11.0 is below the supported CLI minimum. The Windows launcher selects the local runtime. |
| TypeScript and Vite production build | Passed. The production resource is `dist`. The fictional adapter is excluded. |
| Domain, service, manifest and adapter tests | 18 passed. Includes the actual resolver and three action handlers with simulated Jira, Confluence and storage responses. |
| Local browser journey | Passed in headless Edge, including linking, changed-rule rejection, simulated comment, manual correction, access failure, filters and viewport widths from 320 to 1360 pixels. |
| Local manifest validation | Passed the full validator in the CLI’s bundled `@forge/manifest` against the built resource. |
| `forge whoami` and `forge lint -e development` | Signed in. Authenticated lint passed with no issues. |
| `forge deploy -e development` | Passed after moving TypeScript's no-emit behavior to the type-check command. Version 2.0.0 was uploaded, validated and deployed. |
| `forge install list -e development` | One installation lists **Jira (Required), Confluence** at the latest major version 2, status **Up-to-date**. The demo site and current development deployment expire on 19 March 2027. |

## Required for a live submission

1. Open the existing demo site as the signed-in user. Verify the Jira project page, issue panel, user consent, native editor tables, actual page version reads and all four outcomes. See the [live walkthrough](JUDGES.md#prepare-a-test-area).
2. Use fictional records to verify stale drafts, the Jira comment ID and URL, access revocation, and correction on rescan. Test the KVS conditional write under concurrent confirmations.
3. Demonstrate **DecisionGuard Analyst** using real action calls and real citations. Until then, leave the Best Agents claim out of the submission. Verify the portal and consent flow on a second user.
4. Deploy production, enable **Sharing** for external admins, and obtain the real link in the developer console. Have another admin install from the link on a fresh authorized site. Leave access active for the judges.
5. Record the real flow, publish a public YouTube demo under five minutes and submit the required fields and working links on Devpost. See [the submission checklist](DEVPOST.md).

## Operational limits

- The four-issue cap remains in place until real invocation times are measured. The app uses two simultaneous issue reads and deduplicates page reads within a scan.
- One linked decision per issue. No automatic requirement discovery, scheduled scans or inferred approvals. The installed app uses Confluence as its decision source. Live page access under a signed-in user's permissions still needs verification.
- Freshness is established on a read, preview or confirmation. An open screen can age. The final read and Jira write cannot be made atomic across products.
- Unknown comment outcomes block automatic resubmission. The latest 100 visible comments are checked. An unresolved receipt requires human inspection. No automatic deletion of old scan and receipt keys on unlink.
- Link sharing, reviewed comment visibility and storage retention should be assessed before using sensitive project data. Use fictional material for the public demo.
