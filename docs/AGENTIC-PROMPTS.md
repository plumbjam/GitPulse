# Repository agent guidance

Use [AGENTS.md](../AGENTS.md), the [project index](project/README.md), and the active ticket. Keep each change within the requested scope.

1. Identify the expected outcome, affected paths and smallest meaningful verification.
2. Preserve existing behavior and user changes. Expand scope only when evidence shows a direct dependency or regression.
3. Validate through the feature's normal entry point. Record the commit and separate automated checks, browser review, listening and live deployment evidence.
4. Update the ticket and project plan with the result. Record material decisions in the [decision log](project/DECISION-LOG.md). Put setup commands in [DevOps](DEVOPS.md), product behavior in the [README](../README.md), and tool-specific setup in that tool's guide.

Keep credentials, private data and local artifacts out of commits, screenshots and logs. Use synthetic data for examples and demos. Obtain authorization for production changes and shared-history rewrites. Leave a concrete release or recovery record for changes that affect compatibility.

New tickets should state scope, exclusions, acceptance criteria, verification and documentation impact. Include model, effort and relevant skills for delegated implementation. Keep previous evidence in the existing ticket or decision log when a decision changes.
