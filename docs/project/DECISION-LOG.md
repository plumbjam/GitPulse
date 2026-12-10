# GitPulse decision log

## 2026-12-03 - Isolate the signed-in calendar from the public cache

- **Status:** Implemented locally. Controlled live comparison pending.
- **Decision:** Exchange a PKCE authorization code in the Worker with an OAuth App that requests `read:user`. Query the consenting account's own GitHub calendar through `viewer`. Return the calendar with a short expiry and keep it in browser memory.
- **Rationale:** The public lookup keeps its separate installation credential and shared cache. The signed-in Worker response can omit both the GitHub access token and repository details. [GitHub OAuth authorization](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps) · [GitHub contribution collection](https://docs.github.com/en/graphql/reference/users#contributionscollection)
- **Consequences:** The public view remains available. Enabling the signed-in Pages build requires a configured public endpoint and explicit viewer settings. The live same-viewer comparison remains a release gate.
- **References:** [T-010](tickets/T-010-add-signed-in-contribution-calendar.md).
- **Follow-up on 4 December 2026:** The owner verified the local signed-in comparison and return to public view. The hosted comparison remains part of T-011.

## 2026-12-03 - Accept small differences in public calendar counts

- **Status:** Accepted by the owner for public accuracy. The controlled public visibility check passed.
- **Context:** The dedicated GitHub App returned daily counts and levels, with observed total differences up to 2.77% against signed-out profiles. In a stable 2025 sample, day counts differed by at most two.
- **Decision:** Use the GitHub API series as returned. For the reference profiles, use about 5% total difference as the working review tolerance, confirm the agreed dates and spot-check individual days. The quiet reference remains at zero. Label the source and explain that profile counts can differ slightly.
- **Result:** After the controlled account disabled private contribution sharing, both the signed-out profile and fresh installation-token responses returned one contribution, and both API windows returned zero restricted counts.
- **Consequences:** T-009 can proceed with the tested public credential. It must verify the cache behavior when visibility changes. The signed-in authorization test remains separate.
- **References:** [T-008](tickets/T-008-verify-github-calendar-parity.md#revised-public-accuracy-decision) · [Earlier exact-parity gate](#2026-12-03---hold-the-calendar-backend-for-authenticated-parity-evidence).

## 2026-12-03 - Hold the calendar backend for authenticated parity evidence

- **Status:** Pending verification.
- **Context:** Signed-out Chromium established profile baselines and showed that GitHub's rolling grid and GitPulse's default query have different visible start dates. The existing client does not read GitHub's relative contribution levels.
- **Decision:** Keep the public backend and signed-in implementation gated until a dedicated public credential and a consenting viewer are compared against the corresponding GitHub views. Treat a zero-filled or partial response as insufficient evidence.
- **Result:** A zero-repository installation token returned complete date ranges at one point each. For a fixed calendar year its counts differed from the signed-out profile, so it failed the exact public parity check.
- **Consequences:** T-009 remains gated. Verify a supported alternative and test the consenting viewer's permissions separately. The live preview retains the T-007 estimate.
- **References:** [T-008 findings and controlled comparisons](tickets/T-008-verify-github-calendar-parity.md#findings-on-2026-12-03).

## 2026-12-02 - Match the corresponding GitHub calendar

- **Status:** Accepted by the owner.
- **Context:** The initial preview estimates activity from repository timestamps. Comparing `cheshire137` against GitHub exposed sparse coverage and a label that presents weighted values as push counts. A lookup can make up to 26 requests.
- **Decision:** Keep public username playback available without sign-in and use a small backend to match the signed-out GitHub calendar. Offer optional GitHub sign-in to match the counts available to that viewer. During upstream failures, use the eligible last verified public calendar with its observation timestamp. Keep the demo available when no verified copy can be served.
- **Rationale:** Matching GitHub's viewer context and date range makes the calendar a reliable musical source. Viewer-specific data stays separate from the cache shared by signed-out visitors.
- **Consequences:** Ship the lookup traffic and label fixes independently. Verify credential suitability, visibility and calendar parity before building the production service. Record the cache and authorization boundaries in T-008 before enabling either calendar mode.
- **References:** [Work package](PROJECT-PLAN.md#contribution-calendar-parity), [GitHub profile visibility](https://docs.github.com/en/account-and-profile/reference/profile-contributions-reference#who-can-see-your-contributions-and-achievements) and [existing OAuth issue](https://github.com/plumbjam/GitPulse/issues/2).

## 2026-12-02 - Validate and publish the Pages preview in one workflow

- **Status:** Accepted.
- **Context:** The preview needs an artifact that can be verified on a pull request and published from the approved default-branch revision.
- **Decision:** Extend the existing CI workflow to validate the Pages build and upload `dist`. A separate deployment job runs only on an explicit publish dispatch for the approved default-branch SHA. Vite Pages mode disables authentication at build time.
- **Rationale:** The deployment uses the artifact from the same successful run, and CI can stage the artifact before the repository's Pages source is configured.
- **Consequences:** T-006 configures Pages and the environment branch policy, verifies hosted checks and publishes and smoke-tests the approved SHA.
- **References:** [T-005](tickets/T-005-prepare-github-pages-release.md) and [DevOps guide](../DEVOPS.md#preview-release).

## 2026-12-02 - Preserve both recovery parents and the owner workspace

- **Status:** Accepted.
- **Context:** GitHub still reports `main` at `fca320b` and `codex/init` at `45359d6`. The owner requested handoff before committing and pushing.
- **Decision:** Prepare a two-parent merge on `release/recover-baseline` in a separate worktree. Transfer only the reviewed documentation from the owner workspace.
- **Rationale:** The merge retains the default branch history and the verified application. The owner can review and commit the exact staged candidate.
- **Consequences:** The owner records the merge commit SHA after committing. T-002 handles the dependency and history review before pushing.
- **References:** [T-001](tickets/T-001-recover-release-baseline.md) and [T-002](tickets/T-002-harden-release-baseline.md).

## 2026-12-02 - Lead the preview with a playable demo

- **Status:** Accepted for planning.
- **Context:** The owner asked to recover and enhance GitPulse for a fast public release and supplied an editorial glass design skill. The audit found that the distinctive experience was buried on mobile and only Futuristic had been tuned.
- **Decision:** Make the bundled demo and heartbeat the first experience. Use the supplied skill for visual direction, Vercel React Best Practices for relevant implementation checks and UI UX Pro Max as a secondary UX review. Verify playback with a comparison and real listening.
- **Rationale:** The existing branded instrument already demonstrates the product. A focused layout and mix pass gives it a clearer first impression and preserves the existing implementation.
- **Consequences:** Public username lookup stays in scope. The plan defers production OAuth, additional tuned moods and export until after the preview. The owner-supplied skill remains local unless cleared for distribution.
- **References:** [T-003](tickets/T-003-design-demo-first-experience.md) and [T-004](tickets/T-004-tune-and-verify-playback.md).

## 2026-12-02 - Recover before publishing through GitHub Pages

- **Status:** Accepted for planning.
- **Context:** The audit passed build and 140 tests on `45359d6`. Local `d7e3f06` failed build and 34 tests. GitHub’s default branch contains the original scaffold.
- **Decision:** Prepare a release branch using `45359d6` as the verified comparison, incorporate the current default branch and transfer the new docs independently. Use GitHub Pages at the configured project path for the static preview.
- **Rationale:** This preserves existing work and keeps the shortest verified route to publication.
- **Consequences:** Record current refs before recovery. Require candidate validation, visual and listening evidence, and a separate live smoke result. Implementation and public deployment are subsequent work.
- **References:** [T-001](tickets/T-001-recover-release-baseline.md), [T-005](tickets/T-005-prepare-github-pages-release.md) and [T-006](tickets/T-006-publish-and-smoke-test.md).
