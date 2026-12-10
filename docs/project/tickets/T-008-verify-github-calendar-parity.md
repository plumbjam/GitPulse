# T-008: Prove calendar parity and visibility

## Status

Public investigation complete. The approved accuracy threshold and controlled hidden-count check passed. The signed-in comparison and consent checks remain open for T-010. **GPT-6.2 Astra · High**.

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

Resolve credential suitability, exact date semantics and practical freshness limits during the investigation. If the public credential cannot be verified against the revised accuracy and visibility criteria, leave T-009 gated and return with the evidence.

## Acceptance Criteria

- [x] Public totals for the reference profiles fit the revised tolerance. Complete date coverage and historical sample days were checked, and observed discrepancies are recorded below.
- [ ] A controlled account demonstrates which additional counts its signed-in viewer is authorized to see. The proposed public credential cannot expose extra private activity.
- [ ] The evidence supports a documented decision on the integration, privacy boundary, cache lifetime and rate budget. Document open differences and avoid claiming exact parity.

## Verification Steps

1. Compare the rendered GitHub grids and API results for the same viewer and window. Record public totals and discrepancies without recording private calendar data from real accounts.
2. Exercise opted-in and hidden contribution counts with controlled data, and check that an unauthorized viewer cannot access extra activity.
3. Record a go/no-go decision for T-009 and the authorization requirements for T-010.

## Implementation Notes

Reuse the existing GitHub GraphQL calendar query and normalizer where they preserve the verified semantics. Keep API counts and dates intact and use the revised public tolerance for verification. GitPulse keeps its own visuals and music.

## Documentation Impact

Record the evidence and resulting API decision in this ticket and the decision log.

## Findings on 2026-12-03

The investigation branch is based on `8bb860ccb84db9cf676b34f714a130bc387e34c9` from `development`. No runtime code or deployed configuration changed.

### Signed-out GitHub reference

Observed in isolated, signed-out Chromium with the browser time zone set to UTC. The totals are snapshots of the GitHub profile UI. [Active reference](https://github.com/cheshire137) · [Quiet reference](https://github.com/octocat)

| Profile and view            | Displayed total | Checked day tiles                                             |
| --------------------------- | --------------: | ------------------------------------------------------------- |
| `cheshire137`, rolling view |           7,263 | 30 Nov 2025: 0, 4 Dec 2025: 40, 2 Dec 2026: 17, 3 Dec 2026: 0 |
| `cheshire137`, 2025         |          10,537 | 1 Jan: 0, 6 May: 62, 30 Dec: 0, 31 Dec: 0                     |
| `octocat`, rolling view     |               0 | Visually quiet calendar                                       |

- The rolling grid displayed tiles from Sunday 30 November 2025 through Thursday 3 December 2026. GitPulse's existing UTC query defaults to 4 December 2025 through 3 December 2026, inclusive. Verify what GitHub includes in the rolling headline before treating its first-week layout as the query range. The fixed 2025 reference has visible boundaries of 1 January and 31 December, and is useful for isolating current-day changes.
- GitPulse requests and preserves daily counts, but applies fixed intensity bands. GitHub exposes `contributionLevel` relative to other days on the calendar. Compare day positions, counts and intensity levels independently. Retain GitHub's returned date and separate its display level from the musical intensity if needed. [GitHub calendar fields](https://docs.github.com/en/graphql/reference/users#contributioncalendarday)
- The unauthenticated GraphQL probe returned HTTP 403 with a rate-limit message and no calendar. GitHub documents authenticated access for GraphQL. An authenticated comparison is still required. [GitHub GraphQL authentication](https://docs.github.com/en/graphql/guides/forming-calls-with-graphql#authenticating-with-graphql)
- The existing contribution calendar and refresh tests passed locally (14 tests). They verify fixture normalization and request/session behavior. They do not establish live parity.

The owner confirmed that the controlled profile has private contributions enabled and supplied its signed-in calendar. A fresh signed-out browser check still showed a total one lower than the screenshot. This is a useful pair of reference views. The cause of the difference is unverified, and neither view has been compared against authenticated GraphQL yet. The signed-in screenshot and exact private-view counts are kept out of the repository.

### First authenticated comparison

A dedicated GitHub App installation token with no repository grants passed the public-access check. GitHub returned HTTP 200, complete requested date ranges and `contributionLevel` values. Each measured query cost one point. The installation reported a budget of 5,000 points per hour.

| Public reference and range                         | Signed-out GitHub profile | GraphQL day-count sum | Difference |
| -------------------------------------------------- | ------------------------: | --------------------: | ---------: |
| `cheshire137`, 1 Jan through 31 Dec 2025           |                    10,537 |                10,441 |         96 |
| `cheshire137`, 30 Nov 2025 through 3 Dec 2026      |                     7,266 |                 7,065 |        201 |
| Controlled profile, 30 Nov 2025 through 3 Dec 2026 |                     1,151 |                 1,146 |          5 |
| `octocat`, 4 Dec 2025 through 3 Dec 2026           |                         0 |                     0 |          0 |

- The rolling API sums combine two adjacent requests so the earlier displayed days are included. The GitHub rolling headings were refreshed around 16:18 UTC on 3 December. Rolling totals can change during the day. The fixed 2025 comparison was also rechecked and still disagreed. On 6 May 2025, GitHub displayed 62 contributions and GraphQL returned 61.
- The API totals equalled the sum of daily counts. GitHub also returned a nonzero restricted-contribution aggregate for the active and opted-in controlled accounts. That aggregate is much larger than the observed differences and has no per-day breakdown. The results do not establish the cause of the discrepancy.
- The controlled profile's refreshed signed-out total now equals the total in the earlier owner screenshot. The earlier one-count difference is insufficient evidence of viewer-only activity. A same-viewer API comparison and a controlled visibility test are still needed.

### Controlled comparisons still required

| Case                      | Credential and reference                                                                                                                       | Pass criterion                                                                                                                                           |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Public baseline           | Dedicated GitHub App installation with minimum read permissions and no access to private test repositories, compared with a signed-out browser | Public counts match for active and quiet accounts over the same window. Record the dataset's dates, active days, total and display levels.               |
| Opted-in private counts   | Same public installation, compared with the signed-out view of a controlled account whose owner enables private counts                         | Any additional counts are limited to what that owner has made visible anonymously.                                                                       |
| Hidden private counts     | Same controlled account with public private counts disabled, after the GitHub profile reflects the change                                      | Public profile and public API exclude the hidden contribution. Evidence records only the pass result.                                                    |
| Signed-in authorized view | OAuth with the tested minimum scope for a consenting viewer, compared with GitHub signed in as that viewer                                     | Same-viewer counts match, including the controlled additional activity where visible. Refused or missing permission cannot produce a public cache entry. |

GitHub documents anonymized private counts when the profile owner opts in, and separately exposes a collection-wide restricted contribution count. The aggregate field alone cannot demonstrate which dated cells include those counts. Compare the raw daily series before normalization inserts missing dates as zero. The existing OAuth flow requests `read:user`, which is the first signed-in variant to test. Treat permission-related HTTP 403 responses separately from rate limiting. [GitHub contribution visibility](https://docs.github.com/en/account-and-profile/how-tos/contribution-settings/manage-visibility-settings-for-private-contributions-and-achievements) · [GraphQL contributions collection](https://docs.github.com/en/graphql/reference/users#contributionscollection) · [OAuth scopes](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/scopes-for-oauth-apps)

### Provisional bounds for the backend decision

- Public and signed-in requests use distinct credentials and data paths. Only the verified signed-out day series can enter the shared cache. The public endpoint returns calendar data and its observation time. Viewer-specific data stays out of shared caches, persistent public storage and logs.
- Measure `rateLimit.cost` in the same probe and record the credential's actual budget and reset. Treat the documented primary limits as ceilings, and enforce a lower upstream budget after measuring. Fresh cache hits should use zero upstream requests. Deduplicate in-flight reads for the same normalized username and date window. [GitHub GraphQL limits and query cost](https://docs.github.com/en/graphql/overview/rate-limits-and-query-limits-for-the-graphql-api)
- Initial policy to validate: 15 minutes fresh, with stale public snapshots available for up to 24 hours only on transient failures. Never serve a stale copy when GitHub definitively reports a missing profile or changed visibility. Never cache a partial GraphQL result as verified. Show the observation time on stale data and keep the demo playable when no eligible copy can be served.

**Initial decision:** The zero-repository installation token failed the original exact public parity criterion.

### Revised public accuracy decision

The owner accepted the observed public differences with room for a small increase. Use about 5% total difference on the reference profiles as a working validation threshold while keeping the quiet reference at zero. Compare the same dates, preserve GitHub's API values and document sampled day discrepancies. This threshold is a test baseline for the reference set. The UI should say the API counts can differ slightly from the GitHub profile.

The active reference differed by 0.91% for 2025 and 2.77% in the rolling check. The controlled rolling reference differed by 0.43%. An eight-day 2025 spot-check found four exact values and four differences of one or two. For example, 11 March showed 71 in the profile and 70 in GraphQL, while 17 September showed 47 and 49 respectively.

The public accuracy check passes under this tolerance. No tolerance applies to the privacy boundary.

### Public visibility check

On 3 December 2026 at 16:30 UTC, the owner confirmed that private contributions were disabled on the controlled profile. A fresh signed-out browser showed **1 contribution** in the rolling view. The same zero-repository installation returned **1** across the two queried date windows, with **0 restricted contributions** in both windows. With sharing previously enabled, the same API windows returned 1,146 total counts, including 1,145 restricted counts. The signed-out profile had shown 1,151 under the earlier settings.

The public visibility check passed. The owner was told they could restore the original setting. The observed change is from fresh GitHub responses. T-009 must verify how cache expiry and refresh handle subsequent visibility changes. The signed-in API comparison and consent or denial paths remain open.

**Decision:** T-009 can proceed with the tested public installation and accepted accuracy tolerance. T-010 remains gated on the signed-in authorization checks.
