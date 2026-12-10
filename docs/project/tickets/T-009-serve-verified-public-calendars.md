# T-009: Serve and play verified public calendars

## Status

Implemented and verified locally on 3 December 2026. Ready for review. **GPT-6.2 Sol · High**.

## Scope

Serve the GitHub calendar to signed-out users from a small backend and use it for the grid, music and heartbeat.

## Exclusions

Signed-in calendars, generic API proxying, new music presets and public deployment.

## Requirements

- Implement the supported public data contract proved in T-008. Keep the Pages frontend anonymous and the integration credential server-side. Expose a fixed, validated calendar lookup that returns only the agreed public fields.
- Use bounded caching, normalized keys for the username and date window, in-flight deduplication and limits on upstream requests. Respect GitHub retry signals and prevent arbitrary client queries from consuming the shared credential budget.
- On an upstream failure serve the last verified public calendar for the same user and window within the approved retention limit. Mark it stale and display its observation time. With no eligible copy, show unavailability and keep the demo playable. Never replace a verified calendar silently with an estimate.
- Use **editorial-glass-web-design** for source, freshness and fallback states. Use Vitest and Worker tests for the service contract, and Playwright for the public journey.

## Expected Outcome

An anonymous visitor can play daily activity from GitHub's public calendar API, with small documented differences from the profile display.

## Clarifying Questions

Use the credential, rate budget and cache settings agreed in T-008.

## Acceptance Criteria

- [x] The grid and soundtrack consume the verified date/count series. The UI identifies GitHub calendar data, explains that profile counts may differ slightly and shows the freshness time when serving a stale copy.
- [x] Fresh cache hits use zero upstream requests. Concurrent identical misses share a refresh. Rate-limit or outage simulations do not create a retry storm.
- [x] The service preserves GitHub's public visibility boundary, respects confirmed visibility changes and never stores or returns authenticated viewer data.

## Verification Steps

1. Test validation, cache hit, cache miss, cache expiry, concurrent requests, upstream throttling, stale fallback and demo fallback.
2. Compare desktop and mobile grids against the T-008 reference profiles and verify that playback follows the same dates.
3. Run the [local CI sequence](../../DEVOPS.md#local-ci-sequence), verify an isolated backend candidate and record both revisions.

## Implementation Notes

Prefer reuse of the existing Worker project and normalized calendar model if the approved public route and credential can remain isolated from OAuth. Record the cold-lookup and refresh budgets and confirm them in tests.

## Documentation Impact

Update the README, data and mapping spec, DevOps guide and backend setup instructions for the approved public endpoint and fallback.

## Local verification on 3 December 2026

- Both candidates were built from `dev/verify-calendar-parity` based on `8bb860ccb84db9cf676b34f714a130bc387e34c9`, with the T-009 working changes. The configured Pages entry asset was `index-7WjYCBny.js` (SHA-256 `50de09941dd503f3b7ffbab007ac2dfe279ad6a6e079d4c0598e52a5f5fcc962`). The Wrangler dry-run bundle SHA-256 was `f1bab4f32e56018d6c0f8f3dc281fc9584f483bd1551bfb72de823fbf0f468f3`.
- Node 22 lint, frontend and Worker type checks, and 158 tests passed. The LF-normalized repository formatting check passed. The Pages artifacts passed validation with and without the public Worker URL. Vite reported an 884.67 kB visual canvas chunk. Wrangler bundled the Worker with its SQLite Durable Object binding in dry-run mode.
- An isolated local Worker used the T-008 zero-repository test installation. The active reference yielded 7,065 API contributions against 7,266 on the signed-out profile (2.77% difference). The quiet reference returned zero in both views. The opted-in controlled reference was within 0.5%. Warm case variants returned the same snapshots.
- Chromium checked the live local Worker at desktop and mobile widths. Selecting a contribution day cued the matching audio step. Play, pause and stop passed. A simulated stale response displayed its original verification timestamp. A cold-outage fixture left the demo playable. Unit tests covered verification failures, restricted-count expiry, shared budget exhaustion and the retry cooldown.
- Cold refreshes reserve one or two GraphQL points. The shared budget reserves 30 points per minute and allows four concurrent refreshes. Cache hits call neither the GraphQL endpoint nor the token endpoints. Optional browser REST requests still provide repository insights.

[T-010](T-010-add-signed-in-contribution-calendar.md) covers the signed-in calendar. [T-011](T-011-release-contribution-calendar-parity.md) covers deploying the Worker, configuring Pages and verifying the published service.
