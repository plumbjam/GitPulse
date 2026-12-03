# T-007: Reduce lookup traffic and clarify the estimate

## Status

Complete locally. Implementation and local verification are complete. Hosted CI and publication are pending. **GPT-6.2 Sol · High**.

## Scope

Reduce the request cost and clarify the data source in the live public preview.

## Exclusions

Calendar backend, visitor sign-in and changes to the estimate formula or music mapping.

## Requirements

- Limit the initial lookup to the profile and repository list. Fetch detailed languages only on explicit request, and bound and pace that work.
- Reuse fresh results and share in-flight requests for matching normalized usernames. Respect GitHub's retry window, avoid retry storms and preserve existing playable data on failure. [GitHub REST API best practices](https://docs.github.com/en/rest/using-the-rest-api/best-practices-for-using-the-rest-api)
- Label the grid **Estimated repository activity** and stop presenting its weighted total as a count of pushes.
- Apply **editorial-glass-web-design** to changes in lookup, status or error states. Use Vitest for request counts and browser verification for the visitor workflow.

## Expected Outcome

A cheaper, honestly labelled preview that can ship before the calendar work.

## Clarifying Questions

None.

## Acceptance Criteria

- [x] A cold lookup for a valid account makes at most two initial GitHub requests. A repeat while fresh makes zero, and concurrent requests for the same normalized username share the same work.
- [x] Detailed languages load on explicit request. Repeated clicks, partial failures, and GitHub rate-limit responses do not cause request bursts.
- [x] Rate-limit feedback uses GitHub's retry time when provided. The demo or previously loaded activity remains playable. The weighted estimate never appears as a push count.

## Verification Steps

1. Use mocked fetches to verify request budgets, case normalization, duplicate and concurrent lookups, partial failures and retry handling.
2. Browse desktop and mobile candidates and exercise lookup, language details, a simulated rate limit and recovery to the demo.
3. Run the [local CI sequence](../../DEVOPS.md#local-ci-sequence) and record the candidate and checks.

## Implementation Notes

Reuse the current REST client and lookup path. Confirm which repository detail panels can use the primary language from the repository response while detailed breakdowns are deferred.

## Documentation Impact

Update the README and data and mapping spec to describe the actual estimate, language loading and retry behavior.

## Verification record on 2026-12-02

- Implementation branch `dev/reduce-github-lookup-traffic` starts from `df63d6f6c973c7c7c816bcd58cf620d8066d63b8`. The staged candidate tree was `31b9bbd71b454e9fd1252b173f7dd6bf60c10777` at verification.
- A cold lookup uses only the profile and repository-list requests. Five-minute in-memory caches reuse successful lookups and language results. Language details load explicitly for a sample of up to six recent repositories, with one request in flight and at least 350 ms between requests. GitHub's retry time blocks further REST traffic. With no usable retry time, the app waits at least one minute.
- Clean Node 22 root and Worker installs, lint, formatting, both type checks, all 150 tests and the Pages build and artifact check passed. The build still reports the pre-existing visual canvas chunk-size warning.
- Isolated Chromium at 1440 px and 360 px verified keyboard lookup, two cold calls, zero cached calls, optional paced details, partial language results, timestamped rate-limit feedback, playback continuity and return to the demo. A retry during the cooldown made no request and preserved the partial report. No unintended horizontal scrolling was observed. GitHub responses were mocked to avoid consuming its live quota.
- The estimate is labelled **Estimated repository activity**, and weighted values are shown as activity points across the grid, timeline and profile. The estimate formula and musical mapping stayed the same.
- This is local implementation evidence. Hosted CI and publication are pending. The implementation branch and the documentation-only planning branch remain separate.
