# GitPulse Worker

The Worker serves public calendars and optional signed-in viewer calendars. Its two GitHub credentials are separate. [Data and playback](../docs/DATA_AND_MAPPING_SPEC.md) · [OAuth setup](../docs/OAUTH_SETUP.md)

## Public calendar setup

1. Create a GitHub App with no repository or account permissions and webhooks disabled. Install it on a test account, confirm **No repositories**, and generate a private key. [GitHub App installation authentication](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/authenticating-as-a-github-app-installation)
2. Copy [wrangler.toml.example](wrangler.toml.example) to `worker/wrangler.toml` if needed. It includes `nodejs_compat` and the SQLite Durable Object migration. Set `PUBLIC_CALENDAR_ORIGINS` to the comma-separated frontend origins.
3. In the ignored `worker/.dev.vars`, configure `PUBLIC_GITHUB_APP_CLIENT_ID`, `PUBLIC_GITHUB_APP_INSTALLATION_ID`, and the quoted multiline `PUBLIC_GITHUB_APP_PRIVATE_KEY` PEM. Hosted Workers use a secret binding for the private key. [Local example](.dev.vars.example)
4. From `worker/`, run `npm ci` and `npm run dev`. Set `VITE_GITPULSE_PUBLIC_CALENDAR_URL=http://localhost:8787/api/public-calendar` in the frontend's ignored local environment. Use the frontend origin listed in the Worker config. Pages uses HTTPS.

`GET /api/public-calendar?username=<login>` returns the canonical login, UTC date window, daily counts and levels, verification timestamp, and stale status. A cold refresh uses one or two fixed GraphQL queries. Fresh cache hits make zero upstream requests. The shared cache coalesces identical misses and caps snapshots at 256, refreshes at four in flight, and reserved query points at 30 per minute.

Snapshots are fresh for 15 minutes. Eligible public-only snapshots can be served stale for up to 24 hours from verification. Snapshots with opted-in anonymous private counts expire after 15 minutes. Confirmed missing or inaccessible profiles invalidate their entry. Responses use `Cache-Control: no-store`.

## Signed-in calendar endpoint

With `GITHUB_VIEWER_CALENDAR_ENABLED=true`, `POST /oauth/github/calendar` accepts a one-time code, PKCE verifier and exact allowed redirect URI from the configured frontend origin. It requires `read:user` and returns the consenting viewer's own date series and expiry with `Cache-Control: no-store`. Viewer data bypasses the shared cache. Configure the separate OAuth App ID and `GITHUB_CLIENT_SECRET` per the [OAuth guide](../docs/OAUTH_SETUP.md).

The local developer mode retains `POST /oauth/github/exchange` when viewer mode is disabled. The production viewer configuration disables that token-returning endpoint.

## Validation

From the repository root with both dependency sets installed:

```bash
npm --prefix worker run typecheck
npm run test -- worker/test/index.test.ts worker/test/publicCalendar.test.ts
```

Follow the [release runbook](../docs/DEVOPS.md) for deployment, hosted smoke checks and recovery.
