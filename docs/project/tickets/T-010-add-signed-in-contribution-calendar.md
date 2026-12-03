# T-010: Add the signed-in contribution calendar

## Status

Proposed. Depends on the T-008 visibility decision and the T-009 public contract. **GPT-6.2 Sol · High**. Escalate to **GPT-6.2 Astra · High** for a verified cross-session or permission-boundary defect.

## Scope

Offer optional GitHub sign-in and show the additional calendar activity GitHub allows that viewer to see.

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

Confirm the permission model and the signed-in scope during T-008 before enabling OAuth in a release candidate.

## Acceptance Criteria

- [ ] Same-viewer GitHub and GitPulse counts agree for controlled signed-in and signed-out comparisons, including an account with additional authorized activity.
- [ ] Denied consent, expired sessions, disconnect, account switching and delayed responses cannot leak viewer-specific counts into another session or the public grid.
- [ ] Public lookup and demo playback still work when sign-in is unavailable.

## Verification Steps

1. Run mocked frontend and Worker tests for successful, refused and expired authentication and in-flight session changes.
2. Verify signed-in and signed-out behavior with controlled accounts in isolated browsers. Inspect cache headers and data cleanup without recording private values.
3. Run the [local CI sequence](../../DEVOPS.md#local-ci-sequence) and record the OAuth and frontend candidate revisions.

## Implementation Notes

The current Pages build deliberately disables authentication. This ticket must supply and verify an explicit release configuration before T-011 can publish the signed-in feature.

## Documentation Impact

Update the OAuth setup, README, data and mapping spec and DevOps instructions to explain access, sign-out and fallback.
