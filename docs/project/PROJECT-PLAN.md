# GitPulse project plan

GitPulse serves verified public contribution calendars and optional GitHub sign-in on GitHub Pages. The calendar drives the grid, soundtrack and heartbeat. [Live release record](tickets/T-011-release-contribution-calendar-parity.md#pages-publication-on-10-december-2026)

## Completed release work

| Package                      | Tickets                                                                                                                                                                                                                                                                                                                                                                                 |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Recover and harden           | [T-001 baseline](tickets/T-001-recover-release-baseline.md) · [T-002 validation](tickets/T-002-harden-release-baseline.md)                                                                                                                                                                                                                                                              |
| Demo and playback            | [T-003 demo](tickets/T-003-design-demo-first-experience.md) · [T-004 music](tickets/T-004-tune-and-verify-playback.md)                                                                                                                                                                                                                                                                  |
| Publish the preview          | [T-005 artifact](tickets/T-005-prepare-github-pages-release.md) · [T-006 preview release](tickets/T-006-publish-and-smoke-test.md)                                                                                                                                                                                                                                                      |
| Contribution calendar parity | [T-007 REST budget](tickets/T-007-reduce-github-lookup-traffic.md) · [T-008 parity evidence](tickets/T-008-verify-github-calendar-parity.md) · [T-009 public Worker](tickets/T-009-serve-verified-public-calendars.md) · [T-010 signed-in view](tickets/T-010-add-signed-in-contribution-calendar.md) · [T-011 calendar release](tickets/T-011-release-contribution-calendar-parity.md) |

## Contribution calendar parity

The public path uses the date series visible through the authorized public GitHub API. The signed-in path uses the consenting viewer's own calendar. If the public upstream fails, an eligible last-verified snapshot or the demo remains playable. The [decision log](DECISION-LOG.md) records the accepted display differences and visibility boundary.

## Later work

- Build distinct sound and visual identities for the other moods using the Futuristic listening baseline.
- Explore shareable links and exports that preserve source attribution and viewer privacy.

Use the [DevOps release checks](../DEVOPS.md) for each candidate. The [archive](../archive/README.md) preserves the original plans, and each ticket holds its actual verification evidence.
