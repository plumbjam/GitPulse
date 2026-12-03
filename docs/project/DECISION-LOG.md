# GitPulse decision log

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
