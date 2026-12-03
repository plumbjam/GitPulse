# T-006: Sign off and publish the preview

## Status

Complete. The owner published the preview on 2 December 2026. Live smoke checks passed on desktop and mobile Chromium. Assigned model **GPT-6.2 Sol · High**.

## Scope

Review the same candidate across validation, visuals and listening, publish the approved preview, and verify the actual public site.

## Exclusions

- New launch features, an OAuth rollout, a custom domain and a public announcement.

## Requirements

- Review the **editorial-glass-web-design** verification reference for visual sign-off. Use isolated **Playwright** for the repeatable smoke test. Use **Computer Use** only for an authorised real-device session where interactive verification is needed. Use the [GitHub Pages publishing guide](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) for the Pages setting and deployment.
- Record the approved candidate SHA, CI run, dependency and scan disposition, responsive captures, and listening evidence. Establish that the intended release artifact matches the approved candidate before publishing.
- Execute the publicly visible steps when authorised. Land the release PR on `main` and confirm validation for the resulting commit if the merge changes the candidate SHA. Set GitHub Actions as the Pages publishing source if needed, run the documented deploy action and record the live URL and deployed SHA.
- Smoke-test a clean session at the public URL on desktop and mobile. Verify a direct visit and reload, demo playback and transport, heartbeat, a real public username lookup, truthful estimate labels, and recovery to the demo. Verify rate-limit handling with a controlled mock if it is impractical to exercise live.
- If smoke testing finds a release-blocking issue, follow the recorded rollback path and verify the resulting public state. Record the difference between deployment status and smoke results.

## Expected Outcome

The public GitPulse preview serves a verified release revision at the expected URL, with evidence for the visitor journey and a known recovery path.

## Clarifying Questions

Confirm authority to publish before the public deployment if it has not already been granted. Confirm who can perform the real listening check if T-004 could not complete it.

## Acceptance Criteria

- [x] The candidate passed the required checks and has actual first-visit and real-output listening evidence.
- [x] The GitHub Pages deployment run identifies the approved revision and the public project URL loads. Static assets, Play/Pause/Stop, heartbeat and one real username lookup pass smoke checks.
- [x] The release record includes the deployment link, revision, time, checks, open limitations and verified rollback instructions. The README contains the verified URL and describes the actual preview.

## Verification Steps

1. Compare the deployment input SHA to the signed-off candidate and verify the successful Pages deployment in GitHub Actions.
2. Open `https://plumbjam.github.io/GitPulse/` in a clean browser session. Reload directly, check the desktop and mobile flows, try a public username and play its estimated activity. Confirm that login and token entry are hidden.
3. Record the smoke results and any blocker in this ticket. Check the rollback procedure against the deployed workflow and release history.

## Implementation Notes

E3 estimate — repository-level, medium risk, high confidence once the candidate is approved. Classify failures against the live artifact and release revision before changing code or configuration.

## Documentation Impact

The [README](../../../README.md), [DevOps guide](../../DEVOPS.md#preview-release) and [project plan](../PROJECT-PLAN.md) link to the verified preview or this release record.

## Release record on 2026-12-02

- **Site:** [GitPulse public preview](https://plumbjam.github.io/GitPulse/).
- **Revision:** `36743832d6fd53e90f39a3291b09a24370c050c7` on `main`. GitHub reports the same tree as the reviewed release branch at `c22b793bee59e4748815709fb65d92f0ce699295`. The merged revision passed hosted CI and produced the `github-pages` artifact. [Main CI run](https://github.com/plumbjam/GitPulse/actions/runs/46904905499)
- **Deployment:** The manual publish run validated and deployed that same revision. The deploy job completed successfully at 15:20:25 UTC. [Deployment run](https://github.com/plumbjam/GitPulse/actions/runs/46913069391)
- **Release checks:** Frontend and Worker dependency audits and the release history scan passed during T-002. The demo design and Futuristic listening reviews were approved in T-003 and T-004. The Pages artifact passed its T-005 secret scan and reproducibility checks. [T-002](T-002-harden-release-baseline.md) · [T-003](T-003-design-demo-first-experience.md) · [T-004](T-004-tune-and-verify-playback.md) · [T-005](T-005-prepare-github-pages-release.md)
- **Live smoke:** Fresh desktop and emulated mobile Chromium sessions passed direct visits and reloads, demo Play/Pause/Stop and moving heartbeat checks. GitHub returned HTTP 200 for the real `plumbjam` profile. Both sessions played its activity under the **Estimated activity** label and returned to the demo. Login and token entry were absent. All seven expected site files returned HTTP 200 with the correct content types. A controlled GitHub rate-limit response showed the retry message and preserved the demo.
- **Recovery:** This is the first verified deployment. For a release-blocking issue, use the first-release unpublish path in the runbook and verify the public URL. The procedure was reviewed against the release workflow and GitHub guidance. No live rollback was needed. [Recovery instructions](../../DEVOPS.md#recover-the-preview)
