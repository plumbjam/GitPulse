# T-005: Produce a validated Pages artifact

## Status

Proposed. T-002 enables workflow setup. T-003 and T-004 are required for the final release artifact. Run with **GPT-6.2 Sol · Medium**. Raise Sol to **High** if hosted CI exposes a reproducibility or permissions issue.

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

- [ ] The workflow selects a reproducible artifact from a passing build of the release revision. Its deploy job requires the validation result and has the documented Pages permissions.
- [ ] `dist` works at `/GitPulse/`, including a direct load, a refresh and all built asset URLs. The preview has no shipped token-entry surface or local OAuth config.
- [ ] The [DevOps guide](../../DEVOPS.md) identifies the workflow, Pages setting, expected output, release revision and rollback steps.

## Verification Steps

1. Run the [local CI sequence](../../DEVOPS.md#local-ci-sequence), then `npm.cmd run preview -- --host localhost` and open `http://localhost:4173/GitPulse/` in an isolated browser.
2. Inspect built HTML, assets and artifact packaging. Check the workflow's triggers, job dependencies, permissions and version references against the GitHub Pages guide.
3. Capture available hosted CI evidence for the candidate and record whether the Pages deployment itself still needs verification.

## Implementation Notes

E3 estimate — cross-file, medium risk, high confidence. Reuse existing validation commands. Keep publication behind the explicit release action.

## Documentation Impact

Update [DevOps guidance](../../DEVOPS.md), the [README](../../../README.md) and this ticket with the workflow and artifact evidence.
