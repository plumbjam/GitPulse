# T-008: Prove calendar parity and visibility

## Status

Ready for a bounded technical investigation. **GPT-6.2 Astra · High**. The production architecture depends on the evidence from this ticket.

## Scope

Prove a supported way to obtain GitHub's daily contribution calendar for signed-out visitors and for visitors who choose to sign in.

## Exclusions

Production deployment, general-purpose GitHub proxy, scraping a GitHub profile, and new data collection beyond parity.

## Requirements

- Use GitHub's profile view as the reference. For a common date range and viewer context compare day positions, daily counts, active days and the total. Check GitHub's intensity levels where available. [GitHub calendar schema](https://docs.github.com/en/graphql/reference/users#contributionscollection)
- Test an isolated, dedicated GitHub integration with the minimum permissions needed for signed-out parity. Verify that pre-authorized anonymous private counts are included only where GitHub exposes them publicly.
- Verify the same-viewer signed-in calendar with a consenting test account. Check permission denial, visible private counts, and cases where private counts are hidden. Keep sample credentials and private counts out of public test evidence.
- Record the credential type, scopes, query cost, date and timezone rules, rate budget, and bounded cache freshness and retention policy. Use GitHub's API references and isolated Playwright comparisons. No additional design skill is required.

## Expected Outcome

A supported source and a public/private data contract backed by comparisons.

## Clarifying Questions

Resolve credential suitability, exact date semantics and practical freshness limits during the investigation. If public parity cannot be verified, leave T-009 gated and return with the observed differences and supported alternatives.

## Acceptance Criteria

- [ ] Date-by-date public counts match signed-out GitHub for the same window for `cheshire137`, an active or quiet comparison account and a controlled visibility case. Repeat comparisons against stable historical dates to isolate current-day changes.
- [ ] A controlled account demonstrates which additional counts its signed-in viewer is authorized to see. The proposed public credential cannot expose extra private activity.
- [ ] The evidence supports a documented decision on the integration, privacy boundary, cache lifetime and rate budget. Any unresolved mismatch is recorded and blocks claims of parity.

## Verification Steps

1. Compare the rendered GitHub grids and API results for the same viewer and window. Record public totals and discrepancies without recording private calendar data from real accounts.
2. Exercise opted-in and hidden contribution counts with controlled data, and check that an unauthorized viewer cannot access extra activity.
3. Record a go/no-go decision for T-009 and the authorization requirements for T-010.

## Implementation Notes

Reuse the existing GitHub GraphQL calendar query and normalizer where they preserve the verified semantics. A match means identical calendar data within the selected window. GitPulse keeps its own visuals and music.

## Documentation Impact

Record the evidence and resulting API decision in this ticket and the decision log.
