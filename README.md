# GitPulse

> Your GitHub activity has a sound.

GitPulse is an open-source creative web app that turns one or more GitHub identities into a personalized audio-visual coding signature.

## Current project status

[Operation Recover and Enhance](docs/project/README.md) tracks recovery, the demo-first redesign, playback tuning and the GitHub Pages preview. The release candidate uses the working app from `45359d6`. The [recovery ticket](docs/project/tickets/T-001-recover-release-baseline.md) records validation and the release branch.

## Demo-first preview

The Futuristic demo opens ready to play. **Play demo** starts the sound and live heartbeat. Enter a public GitHub username to replace the demo with estimated activity from recent public repo pushes. Add more usernames to hear their activity together, or choose **Return to demo** to switch back.

Futuristic builds a melody over a four-bar chord progression with driven bass, a detuned synth lead and wide chorus pads. Quiet days hold their place as rests. Higher activity brings in more of the bass, drums and harmony. The same calendar and settings reproduce the same arrangement.

Use the arrow keys to move between days in the contribution grid or audio timeline, then press Enter to cue a day. The public preview uses demo and estimated activity. Local OAuth development is opt-in in the [setup guide](docs/OAUTH_SETUP.md).

![GitPulse demo with its heartbeat monitor and Play demo button](public/gitpulse-preview.jpg)

## Working baseline features

At `45359d6` the app includes:

- public GitHub REST fetching for profile, repositories, and repository languages;
- multi-account normalization and merge logic;
- repo/language summary metrics and approximate repo-push timeline;
- optional GitHub GraphQL contribution calendar fetching with OAuth or an advanced manual token;
- GitHub OAuth login through a Cloudflare Worker broker for contribution-calendar access;
- advanced manual token fallback for development;
- OAuth session tokens stored in `sessionStorage` for the current browser session;
- merged contribution calendar data model with deterministic intensity levels;
- GitPulse-styled contribution grid UI;
- Sora typography and branded GitPulse logo/icon application;
- demo and approximate fallback contribution modes when no token is present;
- deterministic Tone.js loop generation across the full contribution calendar range;
- contribution media bar directly under the grid, using the same dynamic pattern as playback;
- contribution grid and audio player presented as the primary working centrepiece, above the Stage 4.1 visual field;
- active media segment and matching contribution tile highlighting while the loop plays;
- active contribution tile auto-follow inside the scrollable grid;
- safe click-to-play transport with Reset, Skip Back, Play/Pause, Stop, and Skip Forward controls;
- collapsible Pulse Mixer for mood-specific intensity-to-sound mapping;
- default playback start from the first active contribution day, falling back to step 0 for quiet timelines;
- clickable media segments and contribution grid tiles that cue the current playhead without autoplay;
- pause behavior that stops audible playback while preserving the current playhead for the next Play;
- stop/reset behavior that returns the playhead to the first active contribution day;
- one-step skip controls for moving by one contribution day;
- mood-aware BPM defaults with a user BPM override and reset-to-default control;
- louder practical master volume with limiter protection;
- medium-height React Three Fiber visual field with a stationary baseline;
- right-to-left scrolling readings, subtle grid/scanline monitor atmosphere, and a branded static fallback path;
- analyser bridge tapped from the shared Tone output path, exposing waveform, frequency, RMS, and approximate bass/mid/treble energy;
- audio-triggered heartbeat spikes that return to baseline while previous readings retain their shape and scroll left;
- unit tests for REST normalization, repo merge logic, contribution calendar logic, audio state, media timeline mapping, and pure audio mapping helpers.

Not implemented yet:

- full user accounts or database-backed sessions;
- broad backend proxy services beyond the OAuth broker;
- private repository detail access;
- export/share flows;
- downloaded sample packs;
- AI audio features;
- per-account audio layers;
- audio export, recording, or MIDI output.

## Stage 3 audio MVP

GitPulse Stage 3 uses deterministic Tone.js synthesis only.

Current behavior:

- no audio starts automatically;
- the user must click `Play`, which then resumes the browser audio context before playback starts;
- playback starts from the current playhead, which defaults to the first active contribution day;
- playback continues to the final audio step before looping back to the first active contribution day;
- one contribution day maps to one quarter-note step;
- the media bar shows every audio step from oldest to newest;
- each bar represents 4 contribution days;
- contribution intensity drives rhythmic density and accents;
- Pulse Mixer maps activity intensity to sound roles; it does not claim commit, pull request, or issue-specific audio yet;
- the merged contribution calendar is the primary rhythm source;
- if a merged contribution calendar is unavailable, GitPulse falls back to normalized approximate activity data when possible.

Current audio scope:

- one tuned mood: `Futuristic`;
- Futuristic is the first fully configured Pulse Mixer mapping;
- other mood labels currently reuse the Futuristic instrument behavior while keeping their own BPM defaults and in-memory mappings;
- generated synth and drum sounds only;
- no sample downloads;
- no AI audio generation;
- no recording, export, or MIDI output.

## Data sources

GitPulse currently uses two GitHub API surfaces:

### Public REST data

- `GET https://api.github.com/users/{username}`
- `GET https://api.github.com/users/{username}/repos?per_page=100&sort=pushed`
- `GET https://api.github.com/repos/{owner}/{repo}/languages`

This powers:

- identity lookup;
- public repos and repo metadata;
- language breakdowns;
- merged repo summary metrics.

Repository totals cover up to 100 recently pushed public repositories per account. Detailed
language fetching is limited to 24 repositories per account; remaining repositories use their
primary language as an estimate. The profile summary displays these limits. These samples are
separate from the authenticated contribution calendar.

### Optional GraphQL contribution calendar

- `POST https://api.github.com/graphql`

This powers:

- classic contribution-calendar day counts;
- merged day-by-day activity timeline;
- primary timing source for the Stage 3 audio engine.

GraphQL contribution calendar fetching requires an OAuth session token or a manual development token, but the app does not require either to remain usable.

## OAuth and Token Behavior

- when authentication is enabled, GitHub OAuth is the primary connection path;
- a Cloudflare Worker broker exchanges GitHub OAuth codes for access tokens;
- the GitHub OAuth client secret is never placed in frontend code;
- OAuth tokens are stored in `sessionStorage` and cleared when the browser session ends or the user disconnects;
- pending contribution requests are invalidated on authentication changes; older refreshes cannot overwrite newer results;
- manual token input remains available as an advanced developer fallback;
- manual tokens are stored in memory only;
- without OAuth or a manual token, GitPulse falls back to demo or approximate contribution activity;
- if GitHub includes private contribution counts for your token and settings, GitPulse treats them as anonymous count data only.

GitPulse does not infer private repository names, languages, or private repo details from contribution counts.

## Contribution calendar behavior

GitPulse supports these contribution-calendar sources:

- `demo`
- `graphql`
- `approximate`
- `mixed`

Behavior:

- multiple identity calendars are merged by date;
- contribution counts are summed per day;
- `perIdentityCounts` and `sourceUsernames` are preserved;
- missing days are filled with zero-count entries for grid continuity;
- merged data source becomes `mixed` when calendars come from different origins.

## Approximate timeline caveat

GitPulse still keeps the Stage 2 repo-push `days` array.

That data remains useful as:

- a tokenless fallback contribution signal;
- a lightweight repo-centric activity view;
- a backup timing source if GraphQL contribution data is unavailable.

It is not true commit history and should be treated as approximate repo activity, not forensic analytics.

## Browser audio behavior

- browsers block autoplay, so playback begins only after an explicit `Play` click;
- GitPulse calls `Tone.start()` only from that user gesture path;
- repeated transport interactions reuse the Tone transport safely and avoid overlapping duplicate loops;
- `Pause` silences playback and freezes the visual history while preserving the current playhead; the next `Play` starts from that step and resumes the visual clock without a time jump;
- `Stop` clears scheduled playback and resets the visible media timeline back to the first active contribution day;
- `Reset` returns the playhead to the first active contribution day;
- Skip Back and Skip Forward move one contribution day/step and clamp at the timeline ends;
- clicking a media segment or contribution tile cues the current playhead but does not change the loop start or autoplay.
- Pulse Mixer previews are user-triggered one-shot sounds and do not start the main transport or move the playhead.

## Audio controls

- `Futuristic` defaults to `118 BPM`;
- BPM stays in the safe `60-160` range;
- mood changes apply their default BPM unless the user has manually changed BPM;
- `Reset BPM` restores the current mood default and clears the user override;
- user BPM changes update the Tone transport while playing;
- volume stays in the safe `0-100%` range and maps internally to a louder limiter-protected master gain;
- Pulse Mixer settings live in Zustand memory only for now;
- the UI shows the active audio source, timeline origin, loop length, active contribution steps, and current playhead.
- custom media SVG icons live in `src/assets/icons/media/`; `skip-forward.svg` is mirrored from `skip-back.svg`, and the UI can fall back to `lucide-react` icons if an expected media icon is unavailable.

## Visual field status

- instrument attacks write heartbeat-shaped spikes at their scheduled audio times, including extra hits within an activity square; simultaneous voices share a spike, while quiet squares and muted playback produce none;
- the engine supplies timestamped sound events and velocity-based spike heights, avoiding analyser thresholds or cooldowns that could miss close hits;
- a fixed-rate history retains each reading while four seconds of recorded signal scroll right to left, independently of frame rate;
- each pulse has a 140 ms recovery, interrupted by the next hit if necessary; Pause freezes the complete trace, while Stop lets recorded readings scroll offscreen;
- the activity-square highlight and pulses follow the audio-context clock; the heartbeat is a stylized representation of note attacks, not the raw waveform or separate delay/reverb echoes;
- paused playback also disables mixer previews; press Stop or resume playback to preview sounds;
- pause/stop discard scheduled instrument voices and effects so delayed hits cannot leak into a resumed session; Play rebuilds the instrument rack and retains the existing step-based resume behavior;
- reduced motion uses smaller spikes, a slower six-second window, and no writing-end glow;
- the trace fits the visible canvas on resize, and animation updates existing geometry without a React state update per frame;
- the live visual field does not control audio playback and does not remap GitHub data yet.

## Known limitations

- only the Futuristic mood is sonically tuned in Stage 3;
- other mood labels currently reuse the Futuristic engine while keeping their own default BPMs;
- contribution intensity drives rhythm and sound-role mapping, but richer event-type mapping requires richer GitHub data;
- there are no per-account audio layers yet;
- long timelines can create very dense media bars, so individual day segments may become narrow;
- the visual field is now audio-reactive, but it still does not include repo/data-driven mapping, orbit layers, or the broader pulse-field energy planned for later Stage 4 work.

## Local setup

```bash
npm install
npm run dev
```

For OAuth configuration, see [docs/OAUTH_SETUP.md](docs/OAUTH_SETUP.md).

## Quality commands

```bash
npm run format
npm run lint
npm run format:check
npm run typecheck
npm --prefix worker run typecheck
npm run test
npm run build
```

The root test suite includes mocked OAuth Worker tests under `worker/test`; they use synthetic
credentials and make no external requests. CI installs both lockfiles and typechecks the Worker
separately from the frontend.

## Stack

- npm
- React
- Vite
- TypeScript
- Tailwind CSS
- shadcn/ui-style primitives
- lucide-react
- framer-motion
- Tone.js
- zustand
- Vitest + React Testing Library
- ESLint + Prettier
- Husky + lint-staged
- three
- @react-three/fiber
- @react-three/drei

## GitHub Pages preparation

The GitHub Actions CI workflow validates and packages the preview from `dist` at `/GitPulse/`. The Pages artifact includes the bundled demo and public username lookup with authentication disabled. To build, inspect or publish an approved revision, follow the [DevOps release guide](docs/DEVOPS.md#preview-release).

## Project docs

- [Active plan and tickets](docs/project/README.md)
- [Contributing](CONTRIBUTING.md) and [DevOps](docs/DEVOPS.md)
- [Style guide](docs/STYLE_GUIDE.md) and [data and mapping specification](docs/DATA_AND_MAPPING_SPEC.md)
- [OAuth setup](docs/OAUTH_SETUP.md)
- [Agent guidance](AGENTS.md)
- [Historical plans and audit](docs/archive/README.md)

## Open-source positioning

GitPulse is intended as an open-source playground and creative developer tool.
Contributions, issue reports, and implementation ideas are welcome.
