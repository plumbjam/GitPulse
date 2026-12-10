# T-011: Verify and release calendar parity

## Status

Complete. The live public smoke passed and the owner confirmed the production signed-in flow on 10 December 2026. **GPT-6.2 Sol · High**.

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

- [x] Public calendar parity was within the T-008 tolerance. The public playback smoke and the owner's live signed-in check passed. The owner confirmed the return to public view.
- [x] Rate, cache and fallback checks passed. The public-only recovery build passed local artifact validation. The recovery procedure was recorded for this frontend and Worker combination.
- [x] The release record distinguishes candidate, live browser and owner verification and identifies the deployed revisions and run links.

## Verification Steps

1. Run hosted CI and compare the approved artifact and backend revision against the staged environment.
2. Exercise both viewer modes plus cache hit, rate limit, outage, no-cache demo and sign-out in isolated desktop and mobile browsers.
3. After publication is approved, verify the live URL, the deployed revisions and public smoke results. Use a controlled account for signed-in verification.

## Implementation Notes

Capture the before/after request budget, compare `cheshire137` against GitHub as a public regression case, and record browser, audio and release evidence separately.

## Documentation Impact

Update the README, DevOps guide, project plan and this ticket with the verified release and recovery record.

## Candidate and live baseline on 4 December 2026

- The source candidate is `development` at `322e44fc3d84cc498a6e8f10a243dba95195b6bd`. Hosted CI passed and produced Pages artifact `15832465878` with digest `sha256:3d5e073fe3b4b8912e89b4e244c33ec1f50bfd78bdbfa156e47f340bfc5d4956`. The job validated seven static files and the deploy job was skipped. Validate a new hosted artifact with the approved Worker settings before publication. [CI run](https://github.com/plumbjam/GitPulse/actions/runs/47318389248)
- The current Pages URL returned HTTP 200 with entry asset `index-CDMUBxzo.js`. The GitHub deployment record identifies `36743832d6fd53e90f39a3291b09a24370c050c7` in deployment `8230310497`. `main` was at `a41c25627c6772b86d91c3ab79cc717534f01811` and is an ancestor of this development candidate. [Verified preview record](T-006-publish-and-smoke-test.md#release-record-on-2026-12-02) · [Live deployment run](https://github.com/plumbjam/GitPulse/actions/runs/46913069391)
- Wrangler is authenticated after owner sign-in. Cloudflare returned code `10007` for both the proposed `gitpulse-calendar` Worker and the development broker name. The public installation and the OAuth App for the exact Pages callback still need to be confirmed for the first deployment.
- Node 22 ran all 164 tests successfully. The viewer-enabled Pages candidate and the public-only recovery build passed artifact validation with test URLs. The viewer-enabled Worker dry run produced SHA-256 `4a6897d6321643891a50381e6987d9f9db65abd85491de25e5f0543974ee6b78`.
- Isolated Chromium at 1440 px and 360 px compared the rolling window from 30 November 2025 through 4 December 2026. GitPulse returned 7,081 contributions for `cheshire137` against 7,285 on GitHub (2.80% difference). All 370 dates aligned. Of those, 243 daily counts matched exactly, and the largest daily difference was six. Keyboard selection cued the timeline and Web Audio measured a non-silent signal at the output limiter. Human listening on the hosted candidate remains open.
- Mocked browser checks passed for OAuth, returning to public view, account switching, a throttled lookup, a cold outage and a timestamped stale response. Worker tests confirmed zero upstream calls on fresh hits, coalesced concurrent requests, the 30-point-per-minute budget and the shared retry cooldown. Cold calendar refreshes use one or two fixed GraphQL queries instead of deriving day activity from browser REST push dates. Optional browser repository insights retain their separate REST budget.
- [Recovery procedure](../../DEVOPS.md#recover-the-calendar-release) records how to restore the verified public-only Pages build or the previous preview. The recovery build was tested locally. No hosted recovery was exercised.

## Production OAuth preparation on 10 December 2026

- The owner supplied a public Client ID for the OAuth App whose screenshot showed the exact Pages callback. The production-only Worker configuration passed a dry run with that ID and the Pages origin and callback. An unsigned GitHub authorization request reached the sign-in page. The hosted token exchange and signed-in parity still require the production OAuth secret and a consenting account.
- The owner approved the verified GitHub App installation with zero repository access for production public lookups. The dry run passed with that installation configured. The Worker and its OAuth secret were provisioned during the first deployment.

## Hosted Worker verification on 10 December 2026

- Cloudflare deployed Worker version `3c036dad-1b40-45a9-9273-37cb13a03513` at 100% in deployment `aed261d2-5113-441f-b3cc-0f1343f524bf`, from `322e44fc3d84cc498a6e8f10a243dba95195b6bd`. The first upload succeeded before the routing step reported a propagation error. The routing-only retry enabled `gitpulse-calendar.gitpulse.workers.dev`, and HTTPS became available after provisioning. Cloudflare confirmed both secret bindings by name.
- The public route accepted the Pages origin, rejected an untrusted origin, returned `Cache-Control: no-store`, and returned the same snapshot for a case-variant repeat. `octocat` returned zero contributions. The viewer endpoint passed the production-origin preflight and rejected a synthetic invalid authorization code. The legacy token exchange returned 404.
- The live public calendar for `cheshire137` matched the signed-out GitHub date window from 7 December 2025 through 10 December 2026. The Worker returned 7,002 contributions against 7,209 on GitHub (2.87% difference). All 369 dates aligned, 240 daily counts matched exactly, and the largest daily difference was six.
- A local Pages build with the real hosted Worker endpoints passed artifact validation for eight static files. The viewer asset `ViewerCalendarPanel-vEFtS-SF.js` had SHA-256 `78b37e5f21b99508dd7827d4dbd5efe6d77faac4bdaef9d2af48d01bdb8501ef`. Isolated Chromium served that local artifact at the Pages origin and verified a real Worker lookup, grid cueing, and Play/Stop on desktop and mobile. Hosted CI with the real variables and a consenting viewer on the published Pages site remain open.

## Configured CI correction on 10 December 2026

PR #15 exposed the release URLs to the unit test step. Three store tests entered the Worker lookup path instead of their mocked fallback path. CI now supplies the three Actions variables only to the Pages build and artifact checker. Vitest defaults those variables to empty so suites can opt into mocked endpoints explicitly. The corrected hosted CI run is pending.

## Pages publication on 10 December 2026

- Configured CI passed on `development` at `a05c562b3c5e47bd56c98e552adfb8079b2402fd` and on `main` at `8edcd4e3a1e0439887abf28853d2e0c913718e54`. Both commits have tree `2ba2d654f10275266f47cadd6a67371dc9f5799d`. [Development CI](https://github.com/plumbjam/GitPulse/actions/runs/48539491949) · [Main CI](https://github.com/plumbjam/GitPulse/actions/runs/48540229579)
- The manual publish run validated the full `main` SHA and completed Pages deployment `8439982677` at 11:59:46 UTC. It built artifact `16404035099` with digest `sha256:d90a82a30187446494cb299a5db72acca8cb78a0f0d69395df1553be7c58cdea`. The Pages entry and viewer chunk returned HTTP 200 at the public origin. The calendar Worker remains at version `3c036dad-1b40-45a9-9273-37cb13a03513`. [Release run](https://github.com/plumbjam/GitPulse/actions/runs/48540765046) · [Live site](https://plumbjam.github.io/GitPulse/)
- Isolated Chromium at 1440 px and 360 px passed direct visits, reload, a real `cheshire137` lookup covering 369 dates, grid-to-audio cueing, Play/Pause/Stop, and return to the demo. The browser audio analyser measured a non-silent waveform while playing, and the desktop heartbeat rendered distinct frames. Live Pages browser fixtures verified that a 429 or cold outage preserves demo playback and a stale response shows the last-verified time.
- The live sign-in control reached GitHub with the exact callback, `read:user` scope and an S256 challenge.

## Owner acceptance on 10 December 2026

The owner confirmed the live check with a consenting test account. The review covered sign-in, profile comparison, listening after cueing an active day, and returning with **Show public view**. The public-only recovery build was verified locally. A production rollback was unnecessary.

## Public repository review on 10 December 2026

- Redacted credential scans found no matches in reachable Git history, the staged changes, or the configured Pages artifact. The root and Worker dependency audits reported zero known vulnerabilities at review time. Node 22 lint, both type checks, all 164 tests, and the Pages artifact validator passed.
- The README now shows anonymous desktop and mobile demo captures and a short recording of the running demo with its synthesized audio. Local links and media metadata were checked. Setup, playback, contribution and release guidance were consolidated, with earlier release evidence preserved in the tickets and archive.
