# T-001: Restore a working release branch

## Status

Complete. The owner created merge commit `6b76a8ac45b3dfc506514e22c98bc8305876b449`, and its tree matches the candidate validated under Node 22. Assigned model **GPT-6.2 Sol · High**. Escalate to **GPT-6.2 Astra · High** if the new remote baseline contains overlapping store or player changes and a clean integration cannot be established.

## Scope

Recover the working React, Zustand and Tone.js app in a dedicated release branch or worktree. Carry forward the Operation Recover and Enhance documentation and archive moves.

## Exclusions

- Redesigned UI, playback tuning, dependency upgrades and publishing.

## Requirements

- Recheck remote `main` and `codex/init`. Use `45359d6` as the known-good comparison and integrate the current default branch without rewriting either existing branch.
- Transfer the reviewed planning and archive changes as documentation. Inspect the transfer for the store and media-bar changes from `d7e3f06` and for locally supplied `.agents` files. Preserve the original working tree and its untracked skill.
- Use the [repository agent guidance](../../AGENTIC-PROMPTS.md). For React or Zustand contracts, follow the existing selectors and public entry points and use the [React reference](https://react.dev/reference/react) when semantics are unclear. A third-party skill is optional for this recovery pass.

## Expected Outcome

A reproducible release branch with the working application and the approved operation documents.

## Clarifying Questions

None. If remote history has moved materially, record the new evidence before selecting a replacement baseline.

## Acceptance Criteria

- [x] The candidate integrates current `main`, preserves the original local branch and contains the reviewed operation documents.
- [x] The store and media-bar regression from `d7e3f06` is absent from the candidate. Existing OAuth, calendar and playback contract tests are green.
- [x] Both packages installed from their lockfiles with Node 22 and the full local validation sequence passed. The suite passed all 140 tests across 21 files.
- [x] Verified merge commit `6b76a8a` has the expected two parents and the same tree as the validated candidate.

## Verification Steps

1. Compare the candidate and refreshed refs with `git log --oneline --graph --decorate`, `git diff --stat` and `git merge-base --is-ancestor origin/main HEAD`.
2. Inspect the release diff for changes to the store and media bar. Confirm the local skill is still available in the original workspace.
3. Run the [local CI sequence](../../DEVOPS.md#local-ci-sequence) in a clean candidate checkout.

## Implementation Notes

E3 estimate — repository-level, medium risk, high confidence. The first check is the production build on the recovered baseline. Restrict changes to integration and documentation transfer unless validation proves an additional recovery change is required.

### Recovery record on 2026-12-02

- Worktree at `D:/Projects/GitPulse-release` on `release/recover-baseline`. The staged merge has GitHub `main` at `fca320b9bacdffd62c97403a9f96ff21aeba3f6d` as its first parent and the working app at `45359d69271705a5ccaab5904ad5dee2a69b2689` as its second.
- The candidate matches the working app for all non-documentation paths. The reviewed documents and archive moves were transferred separately.
- Local CI passed under Node `22.23.5` and npm `10.9.9`. Both lockfile installs, lint, formatting, frontend and Worker typechecks, all 140 tests, and the production build passed. The build still warns about the large JavaScript chunk and older Browserslist data.
- The local merge commit is verified. T-002 covers the dependency and history review before pushing the release branch.

## Documentation Impact

The [project plan](../PROJECT-PLAN.md), decision log and README identify the recovered candidate. The recovery record and acceptance criteria capture the verification of the owner-created merge.
