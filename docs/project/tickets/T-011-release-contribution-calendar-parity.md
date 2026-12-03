# T-011: Verify and release calendar parity

## Status

Proposed. Depends on T-007 through T-010 for the combined release. **GPT-6.2 Sol · High**. T-007 can ship separately.

## Scope

Sign off on the public and signed-in calendar paths, then publish and verify the approved GitPulse candidate.

## Exclusions

Unapproved production changes, additional data sources and unrelated launch features.

## Requirements

- Verify the approved Pages and backend revisions, hosted CI, GitHub integration configuration and rate budget. Record frontend/backend compatibility and rollback instructions before deploying.
- Use Playwright on desktop and mobile. Read the **editorial-glass-web-design** verification reference for the source, stale and auth states. Repeat the day-by-day comparisons from T-008 against the actual candidate and verify playback with real audio output.
- Exercise rate limits and GitHub outages with controlled responses. Check cache hit behavior, stale timestamps, no-cache demo fallback and sign-out cleanup. Keep verification evidence free of tokens and private calendar content.
- Follow the `development` to `main` promotion and manual Pages release process. Obtain publication approval, then smoke-test the live site and record the deployed revisions.

## Expected Outcome

The public and signed-in views are verified against the corresponding GitHub views, with low request volume and a tested fallback.

## Clarifying Questions

Confirm publication authority and the approved frontend and backend revisions at release time.

## Acceptance Criteria

- [ ] Both viewer modes use the verified GitHub reference window and drive correct grid, playback and heartbeat behavior. Public count differences fit the tolerance recorded in T-008. Public lookup never exposes signed-in activity.
- [ ] Rate, cache and fallback checks pass and the rollback can restore a compatible frontend/backend combination.
- [ ] The release record distinguishes verified candidate checks from actual live smoke results and includes deployed revisions, run links and open limitations.

## Verification Steps

1. Run hosted CI and compare the approved artifact and backend revision against the staged environment.
2. Exercise both viewer modes plus cache hit, rate limit, outage, no-cache demo and sign-out in isolated desktop and mobile browsers.
3. After publication is approved, verify the live URL, the deployed revisions and public smoke results. Use a controlled account for signed-in verification.

## Implementation Notes

Capture the before/after request budget, compare `cheshire137` against GitHub as a public regression case, and record browser, audio and release evidence separately.

## Documentation Impact

Update the README, DevOps guide, project plan and this ticket with the verified release and recovery record.
