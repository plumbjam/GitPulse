# GitPulse Worker

This Cloudflare Worker serves verified public contribution calendars and optional viewer calendars. The public installation credential and the OAuth App secret stay outside the GitHub Pages frontend.

## Public calendar setup

Create a dedicated GitHub App with no repository or account permissions and webhooks disabled. Install it on a test account and confirm that its installation shows **No repositories**. Generate a private key. The Worker checks the minted token's permissions and repository access before making GraphQL queries. [GitHub App authentication](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/authenticating-as-a-github-app-installation)

Copy `wrangler.toml.example` to `wrangler.toml` in `worker/` if there is no local configuration. The example enables `nodejs_compat` and registers the SQLite Durable Object migration. Set `PUBLIC_CALENDAR_ORIGINS` to the comma-separated frontend origins for the environment. Put the test configuration in the ignored `worker/.dev.vars` file. Use the GitHub App's client ID, the installation ID, and the full PEM text as the quoted multiline `PUBLIC_GITHUB_APP_PRIVATE_KEY` value. The [example](.dev.vars.example) lists the settings. For a hosted Worker, set the private key through Wrangler secrets.

Run `npm ci` and `npm run dev` in `worker/`. From the repository root, point Vite at `http://localhost:8787/api/public-calendar` using `VITE_GITPULSE_PUBLIC_CALENDAR_URL` and run `npm run dev`. Use the local frontend origin listed in the Worker configuration. Pages builds require an HTTPS endpoint.

`GET /api/public-calendar?username=<login>` accepts a single GitHub username and returns the GitHub login, date window, daily counts and levels, verification time, and stale status. The service uses one or two fixed GraphQL queries per cold refresh and zero upstream requests on fresh hits. Token minting and the repository access check are reused until the token nears expiry. The shared cache holds up to 256 username/date-window snapshots and coalesces duplicate requests. One-minute windows reserve at most 30 query points, with up to four refreshes in flight. The measured test-installation cost was one point per query out of 5,000 available per hour. [T-008 measurements](../docs/project/tickets/T-008-verify-github-calendar-parity.md)

The Worker respects GitHub's retry time and applies a shared cooldown after transient failures. Entries are fresh for 15 minutes. During an outage, an eligible public-only entry from the same date window can be served stale for up to 24 hours from verification. Entries containing anonymous counts that users opted to share on their profile expire at 15 minutes. Definitive missing or inaccessible profiles invalidate the matching entry. Responses use `Cache-Control: no-store` so the shared Worker cache controls retention.

## Signed-in calendar endpoint

When `GITHUB_VIEWER_CALENDAR_ENABLED=true`, `POST /oauth/github/calendar` accepts a one-time code, PKCE verifier and exact allowed redirect URI from the configured frontend origin. It exchanges the code server-side, requires the `read:user` grant and fetches the consenting account's own calendar. The response contains only calendar data and its expiry, with `Cache-Control: no-store`. The signed-in path bypasses the public cache and disables the developer token exchange on that Worker. [Local OAuth and release settings](../docs/OAUTH_SETUP.md)

## Developer OAuth exchange endpoint

```text
POST /oauth/github/exchange
```

Request:

```json
{
  "code": "github_returned_code",
  "redirectUri": "https://plumbjam.github.io/GitPulse/"
}
```

Success:

```json
{
  "accessToken": "...",
  "tokenType": "bearer",
  "scope": "read:user"
}
```

Failure:

```json
{
  "error": "Friendly error message"
}
```

## OAuth local setup

```bash
cd worker
npm install
cp .dev.vars.example .dev.vars
npm run dev
```

Set these values in `.dev.vars`:

```text
GITHUB_CLIENT_ID=...
GITHUB_CLIENT_SECRET=...
ALLOWED_ORIGIN=http://localhost:5173
ALLOWED_REDIRECT_URIS=http://localhost:5173/GitPulse/,https://plumbjam.github.io/GitPulse/
```

## Validation

From the repository root, with existing root and Worker dependencies installed:

```bash
npm --prefix worker run typecheck
npm run test -- worker/test/index.test.ts worker/test/publicCalendar.test.ts
```

The broker tests mock all upstream requests and use synthetic credentials. They run in the root
test suite and CI. Upstream network/HTTP failures return a CORS-enabled JSON error with status 502.

## Deploy the OAuth broker

```bash
cd worker
cp wrangler.toml.example wrangler.toml
npx wrangler secret put GITHUB_CLIENT_SECRET
npm run deploy
```

`GITHUB_CLIENT_ID`, `ALLOWED_ORIGIN`, and `ALLOWED_REDIRECT_URIS` can be plain Worker vars. `GITHUB_CLIENT_SECRET` must be a secret.

Do not log or commit access tokens, client secrets, or `.dev.vars`.
