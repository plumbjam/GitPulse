# Contributing to GitPulse

## Contribution workflow

1. Start from `development`. Fork the repo first if you lack write access.
2. Create a `dev/<short-description>` branch and keep the change focused.
3. Run the [local CI sequence](docs/DEVOPS.md#local-ci-sequence). Open your PR into `development`. For a fork, use **compare across forks**.
4. Describe the change, checks and known limitations. For visual or audio changes, a screenshot or short recording with demo data helps reviewers.
5. Maintainers merge after CI passes. Releases go from `development` to `main` through a merge commit, followed by an approved Pages deployment.

By contributing, you agree to license your work under [MIT](LICENSE) and confirm you have the right to share it. Attribute third-party code, audio, artwork and other assets in the PR.

## Development setup

Use Node.js 22 from the repository root.

```bash
npm ci
npm run dev
```

Open [localhost:5173/GitPulse](http://localhost:5173/GitPulse/). On Windows, use `npm.cmd` if PowerShell blocks `npm`. Keep the `/GitPulse/` base path. The demo and basic public lookup run without credentials. For the live calendar architecture locally, follow the [Worker setup](worker/README.md#public-calendar-setup) and [OAuth guide](docs/OAUTH_SETUP.md).

## What to preserve

- Normalize GitHub data before it reaches UI, audio or visuals. Preserve dates and per-account source attribution when merging.
- Keep demo, verified GitHub data and push-date estimates labelled. Public Worker failures use the last eligible snapshot or the demo.
- Start audio only after an explicit user gesture. Keep cueing, playback and the heartbeat aligned through the shared timeline.
- Use demo or synthetic data in tests and attachments. Before committing, check your Git author email. GitHub provides a `noreply` address for contributors who keep their email private. [GitHub commit email settings](https://docs.github.com/en/account-and-profile/how-tos/email-preferences/setting-your-commit-email-address)
- Keep credentials and private activity out of changes and logs. Report vulnerabilities through the [security policy](SECURITY.md).

## Git hooks, CI, and labels

Pre-commit applies formatting and lint fixes to supported staged files. Pre-push runs type checking, tests and the build. CI also validates the Worker and Pages artifact. Use `release:major`, `release:minor` or `release:patch` when a tagged release is intended. Tags use `version-X.Y.Z`.

## Documentation

Update the [README](README.md) for changes visitors see. Keep data and playback behavior in the [mapping spec](docs/DATA_AND_MAPPING_SPEC.md), visual and audio direction in the [style guide](docs/STYLE_GUIDE.md), and operational steps in [DevOps](docs/DEVOPS.md). The [project index](docs/project/README.md) links release records and historical plans.
