# GitPulse DevOps

## Local CI sequence

Use Node 22 and an LF checkout to match the [CI workflow](../.github/workflows/ci.yml). From the repository root in a clean candidate checkout, run the Windows equivalents in this order and stop on a failed step.

```powershell
npm.cmd ci
npm.cmd ci --prefix worker
npm.cmd run lint
npm.cmd run format:check
npm.cmd run typecheck
npm.cmd --prefix worker run typecheck
npm.cmd run test
npm.cmd run build -- --mode pages
node scripts/check-pages-artifact.mjs
```

On other platforms use `npm`. The [contributor guide](../CONTRIBUTING.md#git-hooks-ci-and-labels) documents hooks and release labels. CI and [version tagging](../.github/workflows/version-tag.yml) are separate from publishing the site.

After switching to a branch with a different lockfile, rerun both clean installs so the hooks use that branch’s dependency versions.

The Version Tag workflow advances Git tags on `main`. The version printed by npm scripts comes from `package.json` and changes when that file is updated.

## Set up contributor branches

This setup PR goes directly into `main` because it adds the integration workflow. Once it has merged:

1. Create a branch named `development` from the new tip of `main` in GitHub's branch selector. Keep `main` as the default branch. The first `development` push should get a green [CI](../.github/workflows/ci.yml) run. If creating the branch does not start CI, run the workflow manually on `development` with **Publish** unchecked.
2. In **Settings → Rules → Rulesets**, create an active branch ruleset for `development` and `main`. Require a pull request and the GitHub Actions `validate` check, shown on PRs as **CI / validate**. Block force pushes and branch deletions. Set the required approval count to match the available maintainers. A solo maintainer can require PRs and green CI with zero mandatory approvals. [GitHub ruleset options](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets)
3. Keep merge commits enabled for promotions from `development` to `main`. Use a merge commit for each promotion to preserve ancestry across releases. Leave **Require linear history** off for `main`. Contributor PRs into `development` can be squash-merged. If an exceptional fix lands directly on `main`, merge `main` back into `development` by PR before promoting again.
4. Check a regular PR from `dev/*` into `development` and a release PR from the repository's `development` into `main`. CI validates both targets and each branch's post-merge commit. Maintainers check the head branch before merging release PRs.
5. Keep the `github-pages` environment restricted to the default branch. Enable **Private vulnerability reporting** under **Settings → Advanced Security** so the [security policy](../SECURITY.md) can direct reports to a private form. [GitHub private reporting setup](https://docs.github.com/en/code-security/how-tos/report-and-fix-vulnerabilities/configure-vulnerability-reporting/configure-for-a-repository)

The required GitHub Actions check uses the repository's built-in token and requires no paid review service. Keep external review integrations optional and out of the required checks.

## Release dependency checks

Run `npm.cmd audit` at the root and `npm.cmd --prefix worker audit` after dependency changes. The Worker lockfile currently overrides Miniflare’s `ws` to `8.23.1` to address a vulnerability in the version pinned upstream. On the next Wrangler update, check the resolved `ws` version. Remove the override when the upstream dependency ships the patch and the Worker audit and dry-run bundle pass. [T-002 verification](project/tickets/T-002-harden-release-baseline.md#release-verification-on-2026-12-02)

## Preview release

The [first public release record](project/tickets/T-006-publish-and-smoke-test.md#release-record-on-2026-12-02) identifies the live revision, deployment and smoke results.

The [CI workflow](../.github/workflows/ci.yml) builds the Pages preview on pull requests targeting `development` or `main`, pushes to either branch and manual runs. It installs from both lockfiles on Node 22, validates the run's commit, builds in Vite's `pages` mode and uploads only `dist` as the `github-pages` artifact for seven days. The preview uses the `/GitPulse/` base and ships the demo and public username lookup with authentication disabled. The Worker has its own [deployment guide](OAUTH_SETUP.md).

Run `npm.cmd run preview -- --host localhost --strictPort` after the local CI sequence and open `http://localhost:4173/GitPulse/`. Expect the demo player, username input, built CSS and JS, favicon and social image. The artifact checker enforces the static file list and HTML asset paths and checks for source maps, the connection UI, OAuth broker URLs and common GitHub credential formats.

### Verify the public calendar service

Follow the [Worker setup](../worker/README.md#public-calendar-setup) with a dedicated test installation. Verify a cold lookup and a warm repeat for the same username. Then check a reference profile on desktop and mobile, cue a date from the grid, and verify that it selects the matching audio step. The browser uses a public URL supplied as `VITE_GITPULSE_PUBLIC_CALENDAR_URL`.

For a Pages artifact, set `VITE_GITPULSE_PUBLIC_CALENDAR_URL` to the same public HTTPS endpoint ending in `/api/public-calendar` for both the build and `node scripts/check-pages-artifact.mjs`. The `CI` workflow reads this URL from the repository Actions variable `PUBLIC_CALENDAR_URL`. With the variable unset, Pages continues to build the demo and the labelled REST estimate. Configure the public URL after the Worker passes the release smoke checks in [T-011](project/tickets/T-011-release-contribution-calendar-parity.md). Keep the GitHub App private key in Worker secrets.

To validate a signed-in candidate, supply `VITE_GITPULSE_VIEWER_CALENDAR_URL` and `VITE_GITPULSE_VIEWER_CLIENT_ID` to both the Pages build and the artifact checker, alongside the public calendar URL. CI reads the viewer settings from `VIEWER_CALENDAR_URL` and `VIEWER_CLIENT_ID`. Leave the viewer settings unset for the public preview. [OAuth setup and consent checks](OAUTH_SETUP.md)

### Publish the approved revision

1. Open a release PR from `development` to `main`. Confirm green CI and merge it with a merge commit. Confirm green CI for the resulting full `main` commit SHA. On the successful run, find the `github-pages` artifact under **Artifacts**.
2. In repository **Settings → Pages → Build and deployment**, choose **GitHub Actions** as the source. Set the `github-pages` environment's deployment branch policy to the default branch. [GitHub Pages workflow documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)
3. In **Actions → CI → Run workflow**, select `main`, check **Publish the validated preview to GitHub Pages** and enter the full approved commit SHA. The run checks the SHA and builds and validates a fresh artifact. The deployment job publishes the artifact from that same run through the `github-pages` environment. Only one publishing run can execute at a time.
4. Verify the deployment job's URL and smoke-test `https://plumbjam.github.io/GitPulse/`. Record the run URL, SHA and public results in [T-006](project/tickets/T-006-publish-and-smoke-test.md). The local candidate and artifact verification are recorded in [T-005](project/tickets/T-005-prepare-github-pages-release.md).

### Recover the preview

- **Previously verified release.** Identify the last known-good SHA and deployment run in the release record. If that SHA is still at the tip of `main`, dispatch **CI** again with publishing enabled and that SHA. If `main` has advanced, revert the release-blocking change on `development` and promote the verified fix through a release PR. For an urgent revert PR into `main`, merge `main` back into `development` afterward. Compare the repaired build with the previously verified site. Publish the resulting verified `main` SHA using the same workflow. Check the public URL and record the recovery run and revision.
- **First release.** If there is no known-good deployment and the site is live with a release-blocking issue, use **Settings → Pages → Unpublish site** and verify the public URL no longer serves GitPulse. If the deployment failed before the site became live, inspect the failed run. Validate the fix on `main` and dispatch a fresh publish run when approved. [GitHub Pages unpublishing guide](https://docs.github.com/en/pages/getting-started-with-github-pages/unpublishing-a-github-pages-site)
