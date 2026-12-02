# T-006: Sign off and publish the preview

## Status

Proposed. Depends on T-003, T-004 and T-005. Run with **GPT-6.2 Sol · High**. No model escalation is expected. Resolve permission or readiness failures through the release evidence and repository settings.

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

- [ ] The candidate passed the required checks and has actual first-visit and real-output listening evidence.
- [ ] The GitHub Pages deployment run identifies the approved revision and the public project URL loads. Static assets, Play/Pause/Stop, heartbeat and one real username lookup pass smoke checks.
- [ ] The release record includes the deployment link, revision, time, checks, open limitations and verified rollback instructions. The README contains the verified URL and describes the actual preview.

## Verification Steps

1. Compare the deployment input SHA to the signed-off candidate and verify the successful Pages deployment in GitHub Actions.
2. Open `https://plumbjam.github.io/GitPulse/` in a clean browser session. Reload directly, check the desktop and mobile flows, try a public username and play its estimated activity. Confirm that login and token entry are hidden.
3. Record the smoke results and any blocker in this ticket. Check the rollback procedure against the deployed workflow and release history.

## Implementation Notes

E3 estimate — repository-level, medium risk, high confidence once the candidate is approved. Classify failures against the live artifact and release revision before changing code or configuration.

## Documentation Impact

Update the [README](../../../README.md), [DevOps guide](../../DEVOPS.md), [project plan](../PROJECT-PLAN.md) and this ticket with the verified production state.
