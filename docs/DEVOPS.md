# GitPulse DevOps

## Local CI sequence

The [CI workflow](../.github/workflows/ci.yml) currently runs on pushes to `main` and pull requests targeting `main`. Use Node 22 to match CI. From the repository root in a clean candidate checkout, run the Windows equivalents in this order and stop on a failed step.

```powershell
npm.cmd ci
npm.cmd ci --prefix worker
npm.cmd run lint
npm.cmd run format:check
npm.cmd run typecheck
npm.cmd --prefix worker run typecheck
npm.cmd run test
npm.cmd run build
```

On other platforms use `npm`. The [contributor guide](../CONTRIBUTING.md#git-hooks-ci-and-labels) documents hooks and release labels. CI and [version tagging](../.github/workflows/version-tag.yml) are separate from publishing the site.

## Release dependency checks

Run `npm.cmd audit` at the root and `npm.cmd --prefix worker audit` after dependency changes. The Worker lockfile currently overrides Miniflare’s `ws` to `8.23.1` to address a vulnerability in the version pinned upstream. On the next Wrangler update, check the resolved `ws` version. Remove the override when the upstream dependency ships the patch and the Worker audit and dry-run bundle pass. [T-002 verification](project/tickets/T-002-harden-release-baseline.md#release-verification-on-2026-12-02)

## Preview release

The [Vite configuration](../vite.config.ts) targets the `/GitPulse/` repository path. T-005 adds the Pages workflow and establishes the release and rollback commands. T-006 records the first live deployment, its candidate SHA and public smoke results.

- [Validate release dependencies and history](project/tickets/T-002-harden-release-baseline.md).
- [Prepare the GitHub Pages artifact](project/tickets/T-005-prepare-github-pages-release.md).
- [Publish and verify the preview](project/tickets/T-006-publish-and-smoke-test.md).

The planned preview ships as static output with demo and public username lookup. The Worker has a separate [setup and deployment guide](OAUTH_SETUP.md) for a later OAuth release.
