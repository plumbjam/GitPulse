# Operation Recover and Enhance

Updated 2 December 2026 · GitPulse is live on GitHub Pages and passed desktop and mobile smoke tests. [Release record](tickets/T-006-publish-and-smoke-test.md#release-record-on-2026-12-02)

## Release objective

Publish a GitPulse preview at `https://plumbjam.github.io/GitPulse/`. A visitor can play the labelled demo with one click or enter public GitHub usernames to hear their combined activity. The contribution calendar, music and heartbeat make up the instrument. Public lookup uses estimated repo-push activity. The preview ships with the Futuristic preset and runs without sign-in or a Worker deployment.

## Starting point

- Remote `main` at `fca320b` contains the foundation scaffold. Remote `codex/init` at `45359d6` contains the last verified working app. Its 140 tests, build, lint, formatting and Worker typecheck passed in the audit. Recheck both remote refs when recovery starts. [Working baseline](https://github.com/plumbjam/GitPulse/commit/45359d69271705a5ccaab5904ad5dee2a69b2689)
- Local `codex/init` at `d7e3f06` contains an incomplete store and player change. The build and 34 tests failed there. The owner's planning workspace stays on that commit. The recovered candidate on `release/recover-baseline` carries forward its reviewed documentation and integrates GitHub `main` at `fca320b` with the working app at `45359d6`. See the [recovery record](tickets/T-001-recover-release-baseline.md#recovery-record-on-2026-12-02).
- Chromium verified transport, the heartbeat and WebGL fallback. Actual listening and production smoke checks are still open. The first-visit audit found Play below the mobile fold, horizontal overflow and hundreds of keyboard stops. The application already builds for `/GitPulse/`.

## Work packages

Statuses below apply at plan creation. Once execution starts, the ticket files hold current status and verification results.

| Package | Ticket                                                                                                 | Depends on                                                       | Initial status | ChatGPT model and effort |
| ------- | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------- | -------------- | ------------------------ |
| Recover | [T-001 Restore a working release branch](tickets/T-001-recover-release-baseline.md)                    | —                                                                | Ready          | GPT-6.2 Sol · High       |
| Recover | [T-002 Validate release dependencies and history](tickets/T-002-harden-release-baseline.md)            | T-001                                                            | Proposed       | GPT-6.2 Sol · High       |
| Enhance | [T-003 Make the demo the first thing visitors can play](tickets/T-003-design-demo-first-experience.md) | T-002                                                            | Proposed       | GPT-6.2 Sol · High       |
| Enhance | [T-004 Tune Futuristic and verify playback](tickets/T-004-tune-and-verify-playback.md)                 | T-003                                                            | Proposed       | GPT-6.2 Sol · High       |
| Publish | [T-005 Produce a validated Pages artifact](tickets/T-005-prepare-github-pages-release.md)              | T-002 for workflow setup, T-003 and T-004 for the final artifact | Proposed       | GPT-6.2 Sol · Medium     |
| Publish | [T-006 Sign off and publish the preview](tickets/T-006-publish-and-smoke-test.md)                      | T-003, T-004, T-005                                              | Proposed       | GPT-6.2 Sol · High       |

Run one ticket per implementation pass and record its actual result before advancing. The tickets state when Astra would help. Sol is the default across the operation.

## Release checks

1. Record the candidate SHA, green validation, dependency and secret-scan disposition, and the reproducible Pages artifact.
2. Review desktop and mobile captures and the keyboard path. Listen to the same candidate through real output and record the result.
3. After publishing is authorised, verify the public URL, asset paths, demo, username lookup and source labels. Record the deployed SHA and rollback procedure.

## After the preview

1. Enable exact GitHub contribution calendars after the Worker, production OAuth app and session flows pass end-to-end checks. [OAuth setup](../OAUTH_SETUP.md) · [Existing GitHub issue](https://github.com/plumbjam/GitPulse/issues/2)
2. Build distinct sound and visual identities for additional moods using the listening evidence from T-004.
3. Explore shareable URLs and exports while preserving account and source attribution.

The [decision log](DECISION-LOG.md) records planning assumptions. The [archive](../archive/README.md) preserves the earlier product and delivery plans.
