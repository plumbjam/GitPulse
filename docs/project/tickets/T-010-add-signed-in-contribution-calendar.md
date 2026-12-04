# T-010: Add the signed-in contribution calendar

## Status

Complete. Owner verified the local candidate with live GitHub sign-in on 4 December 2026. **GPT-6.2 Sol · High**.

## Scope

Offer optional GitHub sign-in and show the additional activity GitHub allows the signed-in account holder to see on their own calendar.

## Exclusions

Expanding visibility through privileged credentials, storing private repository details, sharing viewer-specific calendars across users and public deployment.

## Requirements

- Reuse the existing OAuth broker where appropriate. Request only the permissions proved necessary and use GitHub as the authority for the signed-in viewer's visibility. Label the signed-in view and keep the public view available.
- Keep viewer-specific responses and credentials out of public caches, persistent public storage and logs. On disconnect, expiry or account switch remove viewer-specific state and discard any pending response from the previous session.
- Keep the public stale-calendar fallback separate. If a signed-in request fails, state which view is shown and use only the eligible public snapshot or demo. Never expose private details or quietly carry a private grid into public mode.
- Read **editorial-glass-web-design** for sign-in, view switching and degraded states. Use isolated Playwright and controlled accounts for authorization and session transitions.

## Expected Outcome

Signed-out visitors get the public calendar. A consenting signed-in viewer can play the additional counts visible to them in GitHub for the same date range.

## Clarifying Questions

Use `read:user` for the consenting viewer. Repeat the visibility comparison against the hosted candidate in T-011. [GitHub GraphQL users reference](https://docs.github.com/en/graphql/reference/users#contributionscollection)

## Acceptance Criteria

- [x] The owner verified the same-account signed-in calendar locally. T-008 and T-009 record the separate signed-out and hidden-count comparisons.
- [x] Denied consent, expired sessions, disconnect, account switching and delayed responses cannot leak viewer-specific counts into another session or the public grid. Verified with automated fixtures.
- [x] Public lookup and demo playback still work when sign-in is unavailable.

## Verification Steps

1. Run mocked frontend and Worker tests for successful, refused and expired authentication and in-flight session changes.
2. Verify signed-in and signed-out behavior with controlled accounts in isolated browsers. Inspect cache headers and data cleanup without recording private values.
3. Run the [local CI sequence](../../DEVOPS.md#local-ci-sequence) and record the OAuth and frontend candidate revisions.

## Implementation Notes

The opt-in Pages configuration requires the public endpoint, the signed-in calendar endpoint, and the public OAuth App client ID. The Worker accepts only the configured origin and callback and requires PKCE. In viewer mode it disables the legacy token-returning endpoint. GitHub identifies the account through the GraphQL `viewer` field. The account holder's own calendar is returned with an expiry of up to 30 minutes. Viewer data stays in tab memory. The public lookup and its cache continue to use the separate installation credential.

## Documentation Impact

Update the OAuth setup, README, data and mapping spec and DevOps instructions to explain access, sign-out and fallback.

## Local candidate verification on 3 December 2026

- The candidate is based on `development` commit `9e46a80e8aa8bde1629552ff9d186787c1bba890`. The signed-in Pages asset `ViewerCalendarPanel-BWeRLBqk.js` has SHA-256 `f4895e9d066e412d30e5aa7b7f4c730ac522f8cd4995256bb9b0f10f22cd5d62`. The Wrangler dry-run bundle has SHA-256 `4a6897d6321643891a50381e6987d9f9db65abd85491de25e5f0543974ee6b78`.
- Node 22 lint, both type checks, 164 tests and both Pages artifact checks passed. The first concurrent validation run hit the demo test's five-second timeout. The standalone full-suite rerun passed. Wrangler bundled the viewer-enabled Worker in dry-run mode.
- A local live public lookup returned the quiet reference calendar with sign-in enabled. Isolated Chromium at 1440 px and 360 px verified the viewer OAuth flow using mocked GitHub responses, date selection, playback controls, removal of temporary authorization storage, return to public view and account switching. Automated tests also covered refused consent, expiry, late responses and unexpected OAuth scopes.
- The real OAuth authorization request reached GitHub's interactive login page.

## Owner verification on 4 December 2026

The owner confirmed the local test with their controlled account passed. This covered GitHub sign-in, comparison with the same signed-in GitHub profile, and clearing the signed-in grid with **Show public view**. The owner reported the outcome without supplying private daily counts. [T-011](T-011-release-contribution-calendar-parity.md) repeats the comparison on the hosted candidate before publication.
