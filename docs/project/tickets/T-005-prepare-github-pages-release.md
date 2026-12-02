# T-005: Produce a validated Pages artifact

## Status

Complete. The workflow and Pages artifact passed local verification on 2 December 2026. Hosted CI and live deployment verification carry forward to T-006. Assigned model **GPT-6.2 Sol · Medium**.

## Scope

Prepare a GitHub Actions workflow and operating instructions that build, validate and stage the preview at the existing `/GitPulse/` project path.

## Exclusions

- Changing the public Pages setting, publishing the site, enabling OAuth, registering a domain or creating a second host.

## Requirements

- Follow the [Vite static deployment guide](https://vite.dev/guide/static-deploy.html#github-pages) and [GitHub Pages workflow documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages). No additional skill is required for this bounded workflow change.
- Build from a clean Node 22 install. Gate deployment on checks for the same candidate SHA and deploy the resulting `dist` artifact through the `github-pages` environment. Keep the first deployment manual and limited to the default branch. Scope write permissions to the deployment job and serialize production deployment runs.
- Use preview configuration with login and token entry hidden. Publish only the generated static output. Check artifact routes and the absence of local OAuth endpoints, secrets and unexpected files or source maps.
- Document the workflow trigger, repository Pages setting and how to redeploy a previously verified revision. Include the first-release recovery path if there is no previous live revision.

## Expected Outcome

A validated, reproducible build with a clear manual release path. The deployment job is ready for T-006.

## Clarifying Questions

None for workflow preparation. If hosted validation is gated by permissions or a missing Pages environment, record the exact remaining check for T-006.

## Acceptance Criteria

- [x] The workflow selects a reproducible artifact from a passing build of the release revision. Its deploy job requires the validation result and has the documented Pages permissions.
- [x] `dist` works at `/GitPulse/`, including a direct load, a refresh and all built asset URLs. The preview has no shipped token-entry surface or local OAuth config.
- [x] The [DevOps guide](../../DEVOPS.md) identifies the workflow, Pages setting, expected output, release revision and rollback steps.

## Verification Steps

1. Run the [local CI sequence](../../DEVOPS.md#local-ci-sequence), then `npm.cmd run preview -- --host localhost` and open `http://localhost:4173/GitPulse/` in an isolated browser.
2. Inspect built HTML, assets and artifact packaging. Check the workflow's triggers, job dependencies, permissions and version references against the GitHub Pages guide.
3. Capture available hosted CI evidence for the candidate and record whether the Pages deployment itself still needs verification.

## Implementation Notes

E3 estimate — cross-file, medium risk, high confidence. Reuse existing validation commands. Keep publication behind the explicit release action.

## Documentation Impact

The [DevOps guide](../../DEVOPS.md#preview-release), [README](../../../README.md#github-pages-preparation), [project plan](../PROJECT-PLAN.md) and [decision log](../DECISION-LOG.md) describe the Pages workflow and release handoff.

## Verification record on 2026-12-02

- Built the T-005 changes over `5b163f52f13370e26288a1e552dc03409bc47696` from clean root and Worker installs under Node 22.23.5. Lint, formatting, both type checks, all 145 tests, the Pages build and the artifact checker passed. Vite reported a size warning for the 885 kB visual canvas chunk (239 kB gzip).
- Actionlint 1.7.12 passed on the updated workflow. The upload uses the validated job's `dist`, and the deploy job uses the same run's artifact. It requires successful validation and a manual publish dispatch for the approved default-branch SHA. Only the deploy job has Pages and OIDC write permissions.
- The artifact contained seven files at its root and in `assets/`. The extracted local tar passed the artifact check and a redacted Gitleaks scan found no leaks. A second build with synthetic OAuth values produced the same SHA-256 for each file. The `index.html` SHA-256 was `58396576285d83d51c14019168c70baea4af27ba841ac0a47a4981676144bbff`.
- Isolated desktop and mobile Chromium loaded and refreshed `http://localhost:4175/GitPulse/`, rendered the public username input and exercised Play, Pause and Stop. Both profiles had no sign-in or token entry. Each built file returned HTTP 200 with bytes matching `dist`.
- The T-005 changes await the owner's commit and push. For T-006, capture the release PR's CI run and artifact, then verify the resulting `main` SHA and its successful CI run. Confirm the Pages source and environment policy, run the manual deployment for the approved SHA and verify the actual public site. [T-006](T-006-publish-and-smoke-test.md)
