# GitPulse

> Your GitHub activity has a sound.

GitPulse turns GitHub activity into music and a live heartbeat. [Try the live demo](https://plumbjam.github.io/GitPulse/) or enter a public GitHub username to hear an estimate of its activity.

[![GitPulse playing the Futuristic demo with a live heartbeat and a public username field](docs/images/gitpulse-desktop.jpg)](https://plumbjam.github.io/GitPulse/)

[View the mobile screenshot](docs/images/gitpulse-mobile.jpg)

## How it works

- Select **Play demo** to hear the Futuristic synth arrangement and see the heartbeat respond to notes. Quiet days become rests, while busier days bring in more of the drums, bass and harmony.
- Enter a public GitHub username to replace the demo with estimated activity from recent public repository pushes. Add more accounts to hear their combined activity, or select **Return to demo** to switch back.
- Use the contribution grid or audio timeline to cue a day. With a keyboard, move between days with the arrow keys and press Enter to cue playback.

GitPulse opens with a playable demo and supports username lookups without signing in. When the public calendar service is configured, the grid and soundtrack use GitHub's daily contribution counts. Counts can differ slightly from the profile. A temporary outage can show the last verified calendar with its timestamp. The demo stays available when there is no eligible copy. Builds without the calendar service show a labelled estimate from recent public repository pushes. [Data sources and music mapping](docs/DATA_AND_MAPPING_SPEC.md) · [Calendar service setup](worker/README.md#public-calendar-setup)

In a build with GitHub sign-in enabled, you can also play the calendar visible to your own GitHub account. Returning to the public view clears the signed-in calendar from the tab. [OAuth setup](docs/OAUTH_SETUP.md)

A first username lookup uses at most two GitHub requests. Repeat lookups reuse fresh results for five minutes within the same page. The profile starts with each repository's listed primary language. Use **Load language details** to request more detail for a sample of recent repositories. If GitHub limits requests, GitPulse shows when to retry and keeps the current activity playable.

## Run locally

Use Node.js 22. From the repository root:

```bash
npm ci
npm run dev
```

Open [http://localhost:5173/GitPulse/](http://localhost:5173/GitPulse/) or follow the URL printed by Vite. On Windows, `npm.cmd` works in PowerShell if script execution blocks `npm`. [Local CI checks](docs/DEVOPS.md#local-ci-sequence)

## Contribute

Open an [issue](https://github.com/plumbjam/GitPulse/issues) for a bug or idea, or branch from `development` as `dev/<short-description>` and open a pull request into `development`. Maintainers promote tested changes from `development` to `main`, then publish an approved commit to GitHub Pages. [Contribution guide](CONTRIBUTING.md) · [Release workflow](docs/DEVOPS.md) · [Security reporting](SECURITY.md)

## Project docs

- [Design and audio style](docs/STYLE_GUIDE.md)
- [Data, contribution estimates and playback](docs/DATA_AND_MAPPING_SPEC.md)
- [First public release record](docs/project/tickets/T-006-publish-and-smoke-test.md#release-record-on-2026-12-02) and [project roadmap](docs/project/README.md)

## License

GitPulse is released under the [MIT License](LICENSE).
