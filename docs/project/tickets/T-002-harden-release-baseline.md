# T-002: Validate release dependencies and history

## Status

Complete on 2 December 2026. The hardened candidate is staged on `release/recover-baseline` over recovery commit `6b76a8a`. Assigned model **GPT-6.2 Sol · High**. Use **GPT-6.2 Astra · High** if applicable advisories require a breaking migration or if credential remediation spans multiple systems.

## Scope

Patch release-relevant dependency advisories, audit the frontend and Worker lockfiles, and review tracked history before making the release branch public.

## Exclusions

- Broad library upgrades, functional changes to OAuth and automatic history rewrites.

## Requirements

- Use upstream dependency advisories and the [Gitleaks documentation](https://github.com/gitleaks/gitleaks) as the primary references. Track any permanent scanning automation under the [existing Gitleaks issue](https://github.com/plumbjam/GitPulse/issues/7).
- Resolve the known Vite advisory on the narrowest supported compatible release, checking the current advisory range at execution. The audited lockfile used `7.3.2`. [Vite advisory](https://github.com/vitejs/vite/security/advisories/GHSA-p4f5-76q4-ffq7)
- Run a redacted secret scan over the release candidate and its reachable history, including previously tracked Worker artifacts. Record disposition without preserving secrets in output. If a credential is confirmed, pause release and route revocation or rotation to its owner.
- Review the publishable file list. Keep local environment files, Wrangler output, and the supplied untracked design skill out of the candidate unless explicitly cleared for distribution.

## Expected Outcome

A patched, repeatable baseline with an evidence-backed dependency and secret-scan disposition.

## Clarifying Questions

None for scanning and patching. A confirmed credential or unavoidable breaking upgrade requires a scoped remediation decision.

## Acceptance Criteria

- [x] Fresh lockfile installs and the local CI sequence pass after the targeted dependency updates.
- [x] Both dependency reports are recorded with disposition of findings. The known Vite advisory is resolved on the candidate version.
- [x] A redacted scan covers the candidate and its reachable history. Findings are resolved or explicitly accepted with a documented rationale before proceeding.

## Verification Steps

1. Run `npm.cmd audit` and `npm.cmd --prefix worker audit` against the release lockfiles. Record the tool output status and relevant advisory IDs.
2. Run `gitleaks git --redact=100 .` with a verified scanner version. Run `gitleaks dir --redact=100` against a clean export of the candidate tree. Review tracked history and the publishable file list. A scan that cannot run remains unverified.
3. Run the [local CI sequence](../../DEVOPS.md#local-ci-sequence) and record the patched version and candidate SHA.

## Implementation Notes

E3 estimate — cross-file, medium risk, high confidence for a compatible Vite patch. Compare both lockfiles before expanding scope. Confirm widespread upgrades have a release-relevant reason.

### Release verification on 2026-12-02

- Both `npm audit` commands returned exit 0 after the update. The original frontend lockfile had 24 reported package findings, including 3 critical. The original Worker lockfile had 6, including 5 high. Both final lockfiles had zero reported findings.
- Vite moved from `7.3.2` to `7.3.8` within Vite 7. The Vite advisory identifies `7.3.8` as the patched version. Compatible lockfile updates also addressed findings in build and lint tooling. [Vite advisory](https://github.com/vitejs/vite/security/advisories/GHSA-p4f5-76q4-ffq7)
- The Vitest 3 line still left test-tooling findings after compatible fixes. Vitest `4.1.12` fixes the published mocker advisories and removes the vulnerable Tinypool dependency. The same 140 tests passed with the existing test configuration. [Vitest advisory](https://github.com/vitest-dev/vitest/security/advisories/GHSA-qxg6-89mg-rqv8) · [Tinypool advisory](https://github.com/advisories/GHSA-85c8-ppgw-ccpr)
- Wrangler moved from `4.87.0` to `4.170.0` and uses the required Workers types v5 peer. A scoped Miniflare override resolves `ws` to `8.23.1` because Wrangler still pulls in Miniflare with `ws` pinned at `8.21.0`. Recheck the override on the next Wrangler update. [WebSocket advisory](https://github.com/advisories/GHSA-37g9-w4hg-h9qr)
- Fresh lockfile installs, lint, formatting, both typechecks, all 140 tests across 21 files, the production build and a Wrangler dry-run bundle passed under Node `22.23.5`. The production build still reports the existing large JavaScript chunk warning.
- Gitleaks `8.30.1`, verified against its release checksum, reported zero findings in the staged candidate export and across the 23 commits reachable from `6b76a8a`, including the historical Worker artifact changes. The publishable tree contains only the environment templates among local configuration paths.

## Documentation Impact

The verification record captures versions, audits and scan coverage. The [DevOps guide](../../DEVOPS.md) records when to review the Worker override.
