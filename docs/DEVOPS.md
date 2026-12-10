# GitPulse DevOps

## Local CI sequence

Use Node.js 22 and LF line endings to match [CI](../.github/workflows/ci.yml). From the repository root:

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

Use `npm` outside PowerShell. Reinstall from both lockfiles when dependencies change. The root suite includes Worker mocks.

## Contributor branches

Open `dev/*` PRs into `development`. Require **CI / validate** on `development` and `main`, block force pushes, and restrict the `github-pages` deployment environment to `main`. Keep merge commits enabled for release promotion so it preserves ancestry. If a hotfix lands on `main`, merge it back into `development`. [GitHub rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets)

## Release dependency checks

Run `npm.cmd audit` and `npm.cmd --prefix worker audit` after dependency changes. The Worker overrides Miniflare's `ws` to `8.23.1`. Review the resolved version when Wrangler updates. [T-002 dependency evidence](project/tickets/T-002-harden-release-baseline.md#release-verification-on-2026-12-02)

## Preview release

The [current calendar release](project/tickets/T-011-release-contribution-calendar-parity.md#pages-publication-on-10-december-2026) records the deployed commits and smoke checks. [T-006](project/tickets/T-006-publish-and-smoke-test.md#release-record-on-2026-12-02) records the earlier preview.

### Verify the public calendar service

Use the [Worker setup](../worker/README.md#public-calendar-setup) and [OAuth runbook](OAUTH_SETUP.md) for setup. For a configured Pages build, set these public variables in **Settings → Secrets and variables → Actions → Variables**.

| Actions variable      | Local build equivalent              | Value                                               |
| --------------------- | ----------------------------------- | --------------------------------------------------- |
| `PUBLIC_CALENDAR_URL` | `VITE_GITPULSE_PUBLIC_CALENDAR_URL` | Worker HTTPS URL ending in `/api/public-calendar`   |
| `VIEWER_CALENDAR_URL` | `VITE_GITPULSE_VIEWER_CALENDAR_URL` | Worker HTTPS URL ending in `/oauth/github/calendar` |
| `VIEWER_CLIENT_ID`    | `VITE_GITPULSE_VIEWER_CLIENT_ID`    | Public OAuth App client ID                          |

CI supplies the values only while building and checking the artifact. Local builds must use the same values for both commands. With the viewer pair unset, Pages builds the public-only view. With all three unset, it builds the demo and labelled push-date estimate.

### Prepare the hosted calendar release

Record the source SHA, green `development` run, live Pages revision and current Worker version. Dry-run and deploy the approved Worker config. Store the private key and OAuth secret as Cloudflare bindings. Use `wrangler deploy` for the first SQLite Durable Object migration. [Worker configuration](../worker/README.md#public-calendar-setup) · [Cloudflare secrets](https://developers.cloudflare.com/workers/configuration/secrets/)

Verify a real public lookup, a warm repeat, browser origin handling and the OAuth callback before enabling Pages. Run configured CI on `development` with **Publish** unchecked. Compare a reference calendar, test fallback states and verify playback on desktop and mobile.

### Publish the approved revision

1. Open a PR from `development` to `main`. Use **Create a merge commit** after CI passes. Verify the resulting full `main` SHA and a green configured run.
2. In **Actions → CI → Run workflow**, select `main`, enable **Publish**, and enter the full approved SHA. The workflow builds, validates and deploys the Pages artifact from that run. Keep Pages set to **GitHub Actions**. [GitHub Pages setup](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
3. Confirm the deployed SHA, then smoke-test [GitPulse](https://plumbjam.github.io/GitPulse/) in clean desktop and mobile sessions. Verify demo, public lookup, grid-to-audio cueing, heartbeat, sign-in, listening and return to public view. Use synthetic or controlled data and record only the outcome of the private comparison.

### Recover the calendar release

- For a sign-in issue, clear both viewer variables and keep the public URL. Rebuild and publish the approved `main` SHA, then verify public lookup and demo.
- For a public Worker issue, clear all three variables and rebuild to restore the demo and labelled estimate. Verify both in a clean session.
- Roll back to a recorded compatible Worker version only after confirming its endpoint contract and bindings. A Durable Object lifecycle change can prevent that rollback. [Cloudflare rollbacks](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/)

### Recover the preview

If Pages code also needs recovery, revert the release-blocking change through `development`, promote the verified fix to `main`, and publish its approved SHA. If a production hotfix lands directly on `main`, merge it back into `development`. Record the recovery run and smoke results.
