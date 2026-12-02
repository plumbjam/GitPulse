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

## Release dependency checks

Run `npm.cmd audit` at the root and `npm.cmd --prefix worker audit` after dependency changes. The Worker lockfile currently overrides Miniflare’s `ws` to `8.23.1` to address a vulnerability in the version pinned upstream. On the next Wrangler update, check the resolved `ws` version. Remove the override when the upstream dependency ships the patch and the Worker audit and dry-run bundle pass. [T-002 verification](project/tickets/T-002-harden-release-baseline.md#release-verification-on-2026-12-02)

## Preview release

The [CI workflow](../.github/workflows/ci.yml) builds the Pages preview on pull requests targeting `main`, pushes to `main` and manual runs. It installs from both lockfiles on Node 22, validates the run's commit, builds in Vite's `pages` mode and uploads only `dist` as the `github-pages` artifact for seven days. The preview uses the `/GitPulse/` base and ships the demo and public username lookup with authentication disabled. The Worker has its own [deployment guide](OAUTH_SETUP.md).

Run `npm.cmd run preview -- --host localhost --strictPort` after the local CI sequence and open `http://localhost:4173/GitPulse/`. Expect the demo player, username input, built CSS and JS, favicon and social image. The artifact checker enforces the static file list and HTML asset paths and checks for source maps, the connection UI, OAuth broker URLs and common GitHub credential formats.

### Publish the approved revision

1. Open the release pull request, confirm green CI and land the approved changes on `main` during T-006. Confirm green CI for the resulting full `main` commit SHA. On the successful run, find the `github-pages` artifact under **Artifacts**.
2. In repository **Settings → Pages → Build and deployment**, choose **GitHub Actions** as the source. Set the `github-pages` environment's deployment branch policy to the default branch. [GitHub Pages workflow documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)
3. In **Actions → CI → Run workflow**, select `main`, check **Publish the validated preview to GitHub Pages** and enter the full approved commit SHA. The run checks the SHA and builds and validates a fresh artifact. The deployment job publishes the artifact from that same run through the `github-pages` environment. Only one publishing run can execute at a time.
4. Verify the deployment job's URL and smoke-test `https://plumbjam.github.io/GitPulse/`. Record the run URL, SHA and public results in [T-006](project/tickets/T-006-publish-and-smoke-test.md). The local candidate and artifact verification are recorded in [T-005](project/tickets/T-005-prepare-github-pages-release.md).

### Recover the preview

- **Previously verified release.** Identify the last known-good SHA and deployment run in the release record. If that SHA is still at the tip of `main`, dispatch **CI** again with publishing enabled and that SHA. If `main` has advanced, open a revert PR to restore the verified site, review its scope and verify the built site against the previous release. After the revert lands, publish the new, verified `main` SHA using the same workflow. Check the public URL and record the recovery run and revision.
- **First release.** If there is no known-good deployment and the site is live with a release-blocking issue, use **Settings → Pages → Unpublish site** and verify the public URL no longer serves GitPulse. If the deployment failed before the site became live, inspect the failed run. Validate the fix on `main` and dispatch a fresh publish run when approved. [GitHub Pages unpublishing guide](https://docs.github.com/en/pages/getting-started-with-github-pages/unpublishing-a-github-pages-site)
