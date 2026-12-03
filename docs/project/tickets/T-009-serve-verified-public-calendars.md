# T-009: Serve and play verified public calendars

## Status

Proposed. Depends on the T-008 public parity decision. **GPT-6.2 Sol · High**.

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

An anonymous visitor can play the same daily activity they see in the signed-out GitHub profile.

## Clarifying Questions

Use the credential, rate budget and cache settings agreed in T-008.

## Acceptance Criteria

- [ ] The grid and soundtrack consume the verified date/count series. The UI identifies GitHub calendar data and shows the freshness time when serving a stale copy.
- [ ] Fresh cache hits use zero upstream requests. Concurrent identical misses share a refresh. Rate-limit or outage simulations do not create a retry storm.
- [ ] The service preserves GitHub's public visibility boundary, respects confirmed visibility changes and never stores or returns authenticated viewer data.

## Verification Steps

1. Test validation, cache hit, cache miss, cache expiry, concurrent requests, upstream throttling, stale fallback and demo fallback.
2. Compare desktop and mobile grids against the T-008 reference profiles and verify that playback follows the same dates.
3. Run the [local CI sequence](../../DEVOPS.md#local-ci-sequence), verify an isolated backend candidate and record both revisions.

## Implementation Notes

Prefer reuse of the existing Worker project and normalized calendar model if the approved public route and credential can remain isolated from OAuth. Record the cold-lookup and refresh budgets and confirm them in tests.

## Documentation Impact

Update the README, data and mapping spec, DevOps guide and backend setup instructions for the approved public endpoint and fallback.
