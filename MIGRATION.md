# Project link storage cutover

Use this procedure on an existing installation before rolling out the versioned link store. The registered DecisionGuard app and its signed installation link remain unchanged. A fresh installation has no legacy writer to drain. Development has completed the pause and enable deployments and logged a hosted transaction. Resume there at step 6 in an isolated test project. Start from step 1 for any environment with active legacy installations. Record observations in [the release log](OPEN_ISSUES.md).

## What changes

Each project previously stored its link list at `dg:<projectId>:links` in KVS. The new [project-links entity](https://developer.atlassian.com/platform/forge/storage-reference/entities-manifest/) uses the same key in a separate namespace. Its integer `version` guards the complete `links` array. This uses the existing `storage:app` scope. Forge does not allow removing a deployed entity or attribute from the manifest. The schema cannot be backported with a major-version override. See [entity deletion and backport limits](https://developer.atlassian.com/platform/forge/storage-reference/entities-manifest/).

- A missing entity reads the legacy list as version zero. Only an absent legacy key means an empty project. Malformed data, duplicate issues, invalid IDs, more than four links and read failures stop the operation. Scans and agent reads never migrate a project.
- Versioned entities support up to 20 links in the new build. The four-link validation above applies only to legacy KVS data. Once a project has more than four links, earlier releases reject that list. Keep the expanded reader when rolling back other changes.
- The first authorized edit checks the displayed version. It imports the validated list as version one using [create-only semantics](https://developer.atlassian.com/platform/forge/storage-reference/entities-api/). It then attempts the user's edit as a [conditional transaction](https://developer.atlassian.com/platform/forge/storage-reference/entities-transactions/). The server checks version one and writes version two in the same operation. Each later successful edit increments the version once.
- If a create succeeds but the edit does not, version one still contains the original list. Once any entity exists it is authoritative, including when all links are removed. A stale or unconfirmed edit returns a refreshed board and notice. Review it before submitting another change. A failed refresh is an error.
- The legacy list remains a backup. Do not edit or blindly restore it. Old temporary lock keys are unused. Comment claims and findings remain in KVS. Older comment attempts missing the approved body fingerprint require manual review of Jira activity.

## Development deployment

Use the registered app in the correct Developer Space. Confirm authorization, the demo site, both products and the version before deploying. The commands below assume Node 24 and the Forge CLI on PATH. The Windows launcher also accepts `.\decisionguard.cmd forge` in place of `forge`.

1. Record the active deployment and installation. Pick a fictional project. Capture the current mappings privately with their issue keys, source page and decision IDs. Verify the source revision and test it.

   ```sh
   git rev-parse HEAD
   git status --short
   npm run check
   npm run test:browser
   forge lint -e development
   forge deploy list -e development
   forge install list -e development
   ```

2. Stop all old clients from editing links. Use a controlled maintenance window for the project. The old version ignores the new variable. Set the pause flag and deploy the candidate while editors are stopped. [Forge variables](https://developer.atlassian.com/platform/forge/cli-reference/variables-set/) apply on deployment.

   ```sh
   forge variables set -e development DECISIONGUARD_LINK_WRITES paused
   forge deploy -e development
   forge install list -e development
   ```

3. Check the deployment and installation version. If Forge requires an upgrade, review the change and obtain authorization for that site first. Ensure the previous version no longer handles edits, all prior invocations have ended and the legacy mappings are stable. Allow the [user invocation runtime window](https://developer.atlassian.com/platform/forge/limits-invocation/) to elapse after the paused deployment. Verify that an authorized link edit is blocked during the pause. Stop if older writers can still run or mappings differ.
4. Enable edits on the same candidate and redeploy. Reload all open tabs before continuing.

   ```sh
   forge variables set -e development DECISIONGUARD_LINK_WRITES enabled
   forge deploy -e development
   forge install list -e development
   ```

5. In the test project use **Link issue → Find decisions → Save and scan**. Check that previous links survived. Reload, rescan and verify against the intended mappings. Inspect `forge logs -e development` for **DecisionGuard project-links transaction committed** with the new version and the invocation time. Correlate the entry with the test. Local test output is insufficient.
6. Open two editable tabs at the same version. Change a link in the first tab, then submit a different change from the second tab without rescanning. Expect a refresh notice and preservation of the first edit. Repeat with overlapping submissions. Verify one winner and a refreshed loser, then reapply only the intended second edit after reviewing current data. In an isolated test project remove the last link and confirm a fresh scan remains empty.

## Stop and recovery

If results are uncertain, stop edits, deploy the entity-aware version with the pause flag and inspect the effective version, logs and current links. Fix forward with the same schema. Do not roll back to legacy-only writers, delete the entity or overwrite a newer list from backup. Retain the backup through verification. Plan cleanup separately with the owner under the data retention policy.

Repeat only after explicit release authorization for production. Recheck the active **Sharing** setting and the existing signed installation link with an external site administrator. Record the deployment version and installation result separately. See [Atlassian distribution](https://developer.atlassian.com/platform/forge/distribute-your-apps/).
