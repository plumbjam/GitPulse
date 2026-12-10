# GitPulse OAuth setup

GitPulse offers optional GitHub sign-in for the account holder's own contribution calendar. The public lookup remains available without GitHub sign-in. The release uses a GitHub OAuth App with `read:user`, state validation and PKCE. GitHub documents `read:user` for private and internal contributions. Verify what the API returns for a controlled account before enabling the hosted release. [GitHub OAuth authorization](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps) · [GitHub contribution collection](https://docs.github.com/en/graphql/reference/users#contributionscollection)

The Worker exchanges the authorization code server-side and queries the fixed GraphQL `viewer` calendar. The browser receives the login, date window, daily counts and levels, verification time, and expiry. The Worker returns `Cache-Control: no-store`. The tab holds the signed-in calendar in memory for up to 30 minutes. Returning to the public view, switching accounts, leaving the page or expiry clears it and stops playback. Only the short-lived OAuth state and verifier use session storage.

## Local setup

1. Register an OAuth App under **GitHub → Settings → Developer settings → OAuth Apps**. Set the homepage and authorization callback to `http://localhost:5173/GitPulse/`.
2. Follow the [Worker setup](../worker/README.md#public-calendar-setup) to configure the separate public calendar test installation. Then add these settings to the ignored `worker/.dev.vars` file.

```dotenv
GITHUB_VIEWER_CALENDAR_ENABLED=true
GITHUB_CLIENT_ID=your-local-oauth-client-id
GITHUB_CLIENT_SECRET=your-local-oauth-client-secret
ALLOWED_ORIGIN=http://localhost:5173
ALLOWED_REDIRECT_URIS=http://localhost:5173/GitPulse/
```

3. Add the following public settings to the ignored `.env.local` file.

```dotenv
VITE_GITPULSE_ENABLE_AUTH=false
VITE_GITPULSE_PUBLIC_CALENDAR_URL=http://localhost:8787/api/public-calendar
VITE_GITPULSE_VIEWER_CALENDAR_URL=http://localhost:8787/oauth/github/calendar
VITE_GITPULSE_VIEWER_CLIENT_ID=your-local-oauth-client-id
```

4. Start Wrangler from `worker/` with `npm run dev`. Start Vite from the repository root with `npm run dev`, then open `http://localhost:5173/GitPulse/`. Use the exact callback origin, port and trailing slash.
5. Sign in as a consenting test account. Compare the same rolling date range on GitHub and GitPulse while signed in as that account. To test additional activity, use an account where GitHub shows the owner eligible contributions that the signed-out profile hides. Keep screenshots or logs containing private counts out of the repository.
6. Return to the public view during or after the lookup, deny consent, switch accounts, and check that the grid, timeline and playback only reflect the current view. Removing the signed-in view from GitPulse leaves the GitHub grant in place. The account holder can revoke it under GitHub's **Authorized OAuth Apps**.

## Hosted candidate

Create a separate production OAuth App whose authorization callback is `https://plumbjam.github.io/GitPulse/`. Configure the Worker with the production client ID, `GITHUB_VIEWER_CALENDAR_ENABLED=true`, the Pages origin and exact callback URL. Keep `GITHUB_CLIENT_SECRET` in Worker secrets. The Worker's public calendar route continues to use its separate installation credential.

For the Pages candidate, set `PUBLIC_CALENDAR_URL`, `VIEWER_CALENDAR_URL` and `VIEWER_CLIENT_ID` as Actions variables. Both URLs use public HTTPS endpoints. The viewer URL ends in `/oauth/github/calendar`. Keep the viewer variables unset until the release checks are approved. [Release procedure](DEVOPS.md#verify-the-public-calendar-service)

## Troubleshooting

- **Incorrect redirect**. Compare the entire browser callback with the registered callback and `ALLOWED_REDIRECT_URIS`.
- **GitHub sign-in failed**. Check the Worker feature flag and verify that the OAuth client ID matches on the Worker and frontend. Return to GitHub to authorize again if a one-time code was already used.
- **GitHub permission mismatch**. The Worker accepts the token only when GitHub returns `read:user`. Use a dedicated OAuth App with that grant and check whether GitHub shows the controlled account's additional activity in the signed-in profile.

The earlier developer token UI remains available in local builds using `VITE_GITPULSE_ENABLE_AUTH=true` and the legacy broker route. Use a separate local Worker configuration for it with `GITHUB_VIEWER_CALENDAR_ENABLED=false`. The hosted Pages build uses the viewer-calendar flow.
