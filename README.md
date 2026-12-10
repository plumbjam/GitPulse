# GitPulse

> Your GitHub activity has a sound.

Turn a GitHub contribution calendar into a synth track and a live heartbeat.

**[Play GitPulse](https://plumbjam.github.io/GitPulse/)** · [Watch the 10-second demo with sound](docs/images/gitpulse-demo.mp4) · [Mobile screenshot](docs/images/gitpulse-mobile.jpg)

[![GitPulse playing its synthetic demo on desktop, with the heartbeat monitor, contribution grid and playback controls visible](docs/images/gitpulse-desktop.jpg)](https://plumbjam.github.io/GitPulse/)

## Play a calendar

1. Select **Play demo** to hear the Futuristic synth arrangement. Quiet days leave space, while busier days add bass, drums and harmony.
2. Enter a public GitHub username to play that account’s daily contribution counts. Add accounts to hear them together, or select **Return to demo**.
3. Select a date in the grid or timeline to cue it. Use the arrow keys and Enter to cue from the keyboard.

GitPulse uses GitHub’s daily calendar counts, which can differ slightly from the profile display. During an outage, GitPulse shows an eligible last-verified calendar with its timestamp or keeps the demo playable. [Data and playback](docs/DATA_AND_MAPPING_SPEC.md)

**Log in with GitHub** plays the calendar visible to your own account. **Show public view** clears the signed-in calendar from the tab. The video and screenshots use the synthetic demo. [OAuth and privacy](docs/OAUTH_SETUP.md)

## Run locally

Use Node.js 22.

```bash
npm ci
npm run dev
```

Open [localhost:5173/GitPulse](http://localhost:5173/GitPulse/). On Windows, use `npm.cmd` if PowerShell blocks `npm`. Local builds without a Worker show a labelled push-date estimate for public lookups. [Configure the Worker](worker/README.md#public-calendar-setup)

## Contribute

Open a [bug report or idea](https://github.com/plumbjam/GitPulse/issues), or submit a PR from `dev/<short-description>` into `development`. [Contribution guide](CONTRIBUTING.md) · [Security reporting](SECURITY.md) · [Release record](docs/project/tickets/T-011-release-contribution-calendar-parity.md#pages-publication-on-10-december-2026)

GitPulse code and documentation are open source under the [MIT License](LICENSE). Repository skills carry their own license metadata.
