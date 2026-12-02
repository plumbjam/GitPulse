# T-002: Validate release dependencies and history

## Status

Proposed. Depends on T-001. Run with **GPT-6.2 Sol · High**. Use **GPT-6.2 Astra · High** if applicable advisories require a breaking migration or if credential remediation spans multiple systems.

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

- [ ] Fresh lockfile installs and the local CI sequence pass after the targeted dependency updates.
- [ ] Both dependency reports are recorded with disposition of findings. The known Vite advisory is resolved on the candidate version.
- [ ] A redacted scan covers the candidate and its reachable history. Findings are resolved or explicitly accepted with a documented rationale before proceeding.

## Verification Steps

1. Run `npm.cmd audit` and `npm.cmd --prefix worker audit` against the release lockfiles. Record the tool output status and relevant advisory IDs.
2. Run `gitleaks git --redact=100 .` with a verified scanner version. Run `gitleaks dir --redact=100` against a clean export of the candidate tree. Review tracked history and the publishable file list. A scan that cannot run remains unverified.
3. Run the [local CI sequence](../../DEVOPS.md#local-ci-sequence) and record the patched version and candidate SHA.

## Implementation Notes

E3 estimate — cross-file, medium risk, high confidence for a compatible Vite patch. Compare both lockfiles before expanding scope. Confirm widespread upgrades have a release-relevant reason.

## Documentation Impact

Record versions, scan coverage and any deferred work in this ticket. Update [DevOps guidance](../../DEVOPS.md) if the release checks change.
