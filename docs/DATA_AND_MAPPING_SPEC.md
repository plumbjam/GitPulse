# GitPulse Data and Mapping Specification

## Preview data handoff

The public preview opens with a labelled synthetic calendar for two demo profiles. A pending or failed lookup keeps the current calendar and its playhead available. The first successful lookup replaces the demo identities and cues the new timeline without starting playback. Further successful public lookups merge into the live dataset.

**GitHub contribution calendar** is the source when the public Worker is configured. GitPulse uses each daily count for the grid, timeline, heartbeat and music. A single account uses GitHub's intensity levels for tile colour. Playback and combined calendars derive intensity from the counts. GitHub's rendered profile can differ slightly from the API in counts and intensity. [T-008 comparison](project/tickets/T-008-verify-github-calendar-parity.md)

**Estimated repository activity** uses recent public repository timestamps in builds without the public calendar URL. The displayed activity points are weighted values used for the musical mapping. The optional local OAuth workflow uses a separate credential path.

## 1. Purpose

This document defines the normalized GitPulse dataset and the rules that transform GitHub REST and GraphQL contribution data into that shape.

The core rule is:

> UI, audio, and visuals should use normalized GitPulse data, not raw GitHub API responses.

Stage 2.5 adds a merged contribution-calendar layer, and Stage 3.3A uses that merged calendar as the full-range timing source for both the playable audio engine and the selectable contribution media bar.

---

## 2. Data pipeline

```text
GitHub REST profile/repo/language responses
  ->
REST normalization
  ->
per-identity repo datasets
  ->
multi-account merge
  ->
GitPulseDataset

GitHub GraphQL contribution calendar
  via the public Worker, optional OAuth session or manual development token
  ->
calendar normalization
  ->
per-identity contribution calendars
  ->
calendar merge
  ->
GitPulseDataset.contributionCalendar
  ->
Stage 3 audio pattern generation
```

Current source areas:

```text
src/github/githubClient.ts
src/github/githubNormaliser.ts
src/github/githubMerge.ts
src/github/githubGraphqlClient.ts
src/github/githubContributionNormaliser.ts
src/github/githubContributionMerge.ts
src/github/publicCalendarClient.ts
src/audio/contributionSequencer.ts
src/audio/musicMapping.ts
src/audio/useAudioPattern.ts
src/audio/audioEngine.ts
```

---

## 3. GitHub API scope

### Public REST endpoints

```text
GET https://api.github.com/users/{username}
GET https://api.github.com/users/{username}/repos?per_page=100&sort=pushed
GET https://api.github.com/repos/{owner}/{repo}/languages
```

Constraints:

- public data only;
- no private repo detail access;
- the initial lookup fetches the profile and repository list only. Normalized usernames share in-flight requests and successful results are cached in memory for five minutes;
- the profile uses listed primary languages until a visitor requests detailed language data. This fetches up to six of the most recently pushed repositories across the added accounts, one at a time, with a gap of at least 350 ms between requests. Successful details are reused for five minutes;
- rate limits pause new REST requests until GitHub's retry time, or for at least one minute if GitHub provides no usable time. A partial language result can retain successfully fetched details.

### Verified public contribution calendar

`GET /api/public-calendar?username=<login>` returns the canonical username, a UTC window, verification time, stale status, and an ordered series of dates, counts and GitHub intensity levels. The latest 365 UTC days are padded back to Sunday to align with the public profile grid. GitHub answers one core query and, when needed, a separate query for the leading days. The Worker validates each result before joining the two parts. REST repository details remain optional and cannot replace a verified series.

The Worker uses a dedicated GitHub App installation with zero repository grants. GitHub can include anonymous private counts when the account owner has opted to display them on their public profile. Snapshots containing these counts expire after 15 minutes. Other public snapshots are fresh for 15 minutes and eligible as a timestamped fallback for up to 24 hours on transient failures. A definitive missing or inaccessible profile invalidates the matching snapshot. With no eligible copy, GitPulse reports the lookup failure and leaves the current calendar or demo playable. [Worker setup and cache limits](../worker/README.md#public-calendar-setup)

### Optional viewer GraphQL contribution calendar

The signed-in view queries GitHub's `viewer` using the consenting account and the same UTC date window as the public calendar. The Worker returns only the login, dates, daily counts and levels, observation time, and expiry. Each slice must contain a complete date series whose counts sum to GitHub's total. The browser uses the counts to generate the timeline, audio, and heartbeat. This view covers the consenting account's own calendar. Public lookups for other accounts remain available.

Signed-in results stay in tab memory and bypass the shared public cache. Returning to the public view, changing accounts, expiring the session, or leaving the page discards the signed-in calendar and stops its playback. A failed or refused sign-in leaves the public or demo view available.

The separate local developer token tools use a direct GraphQL request.

```text
POST https://api.github.com/graphql
```

Used for:

- classic GitHub-style contribution-calendar day counts;
- merged daily activity timeline;
- primary audio timing source.

Constraints:

- requires an OAuth session token or an advanced manual token;
- do not attempt this query without a token;
- OAuth tokens are stored in `sessionStorage` for the browser session;
- manual tokens are runtime-only in memory;
- contribution data may include anonymous private counts if GitHub provides them, but GitPulse must not infer private repo details.

---

## 4. Runtime dataset contract

```ts
export type GitPulseContributionDataSource = 'demo' | 'graphql' | 'approximate' | 'mixed'

export type GitPulseContributionDay = {
  date: string
  contributionCount: number
  intensity: 0 | 1 | 2 | 3 | 4
  sourceUsernames: string[]
  perIdentityCounts: Record<string, number>
  dataSource: GitPulseContributionDataSource
}

export type GitPulseContributionCalendar = {
  from: string
  to: string
  totalContributions: number
  days: GitPulseContributionDay[]
  sourceUsernames: string[]
  dataSource: GitPulseContributionDataSource
}

export type GitPulseDataset = {
  identities: GitPulseIdentity[]
  profileMode: 'single' | 'merged'
  repos: GitPulseRepo[]
  days: GitPulseActivityDay[]
  contributionCalendar?: GitPulseContributionCalendar
  summary: GitPulseSummary
  generatedAt: string
  mode: 'demo' | 'live'
}
```

Internal per-identity container:

```ts
export type GitPulseIdentityDataset = {
  identity: GitPulseIdentity
  repos: GitPulseRepo[]
  days: GitPulseActivityDay[]
  contributionCalendar?: GitPulseContributionCalendar
  mode: 'demo' | 'live'
  warnings: string[]
}
```

---

## 5. Data-source meanings

### `demo`

- fixed local fixture data for previews and fallback mode;
- used when the user explicitly loads demo data.

### `graphql`

- real GitHub contribution calendar day counts fetched from GraphQL with a token.

### `approximate`

- contribution-like day counts derived from the Stage 2 repo-push activity timeline;
- used when no GraphQL token is available or GraphQL data is unavailable.

### `mixed`

- merged output containing a blend of `graphql`, `approximate`, and/or `demo` contribution sources across identities.

---

## 6. REST normalization rules

REST normalization remains unchanged from Stage 2:

- normalize identity profile fields;
- normalize repo metadata and dates;
- normalize language maps;
- preserve `sourceUsernames`;
- keep repo-push `days` as approximate repo activity, not commit history.

Those `days` remain useful as fallback contribution input when GraphQL data is unavailable.

---

## 7. Contribution-calendar normalization rules

GraphQL contribution-calendar normalization rules:

1. Flatten `weeks[].contributionDays[]`.
2. Normalize dates to `YYYY-MM-DD`.
3. Create one `GitPulseContributionDay` per day.
4. Set `contributionCount`.
5. Set `perIdentityCounts[username]`.
6. Set `sourceUsernames` to the contributing identity list for that calendar.
7. Calculate `intensity`.
8. Set `dataSource` to `graphql`.
9. Preserve `from`, `to`, and `totalContributions`.

If GraphQL returns `user: null`, return a friendly `User not found.` result.

---

## 8. Intensity calculation

Contribution intensity is intentionally simple and deterministic:

```text
0 contributions -> 0
1 contribution  -> 1
2-4             -> 2
5-9             -> 3
10+             -> 4
```

This is shared between GraphQL normalization, fallback generation, grid rendering, and Stage 3 audio mapping.

---

## 9. Approximate contribution fallback

When no GraphQL calendar is available, GitPulse derives an approximate contribution calendar from the Stage 2 repo-push `days` signal.

Important caveat:

- this is not commit history;
- this is not a GitHub contribution graph clone with exact counts;
- it is a tokenless timing fallback derived from repo activity.

Use cases:

- live mode without a token;
- live mode when GraphQL fetch fails;
- mixed mode where some identities have GraphQL data and others do not;
- Stage 3 audio sequencing when a normalized merged calendar is unavailable.

---

## 10. Calendar merge rules

Merged contribution calendars must:

1. merge by date;
2. sum `contributionCount`;
3. merge `perIdentityCounts`;
4. merge and deduplicate `sourceUsernames`;
5. recalculate `intensity`;
6. preserve all dates across the merged range;
7. fill missing days with zero-count entries for continuity;
8. determine merged `dataSource`:
   - `demo` if all calendars are demo
   - `graphql` if all calendars are graphql
   - `approximate` if all calendars are approximate
   - `mixed` otherwise
9. recalculate `totalContributions` from merged days;
10. avoid double counting the same identity calendar twice.

---

## 11. Summary and UI implications

Stage 2 repo summary metrics still exist and remain useful for:

- repo node count;
- dominant languages;
- stars and forks;
- overall creative energy.

Stage 2.5 adds contribution summary signals such as:

- total contributions;
- active contribution days;
- contribution range;
- peak contribution day;
- contribution data source.

The contribution grid and merged contribution calendar are now the primary rhythm and timing surface for Stage 3.

---

## 12. Demo dataset requirements

Demo data should include:

- at least two identities;
- merged repos and merged contribution calendars;
- quiet periods and contribution spikes;
- visible multi-account overlap;
- `dataSource: 'demo'`.

The existing Stage 2 `Use demo data` flow should keep working without requiring a token.

---

## 13. Privacy and safety rules

Contribution data must respect these rules:

- do not infer private repo names or languages from private contribution counts;
- do not expose token values in logs, errors, or committed files;
- do not expose the GitHub OAuth client secret in frontend code;
- exchange OAuth authorization codes only through the Cloudflare Worker broker;
- treat private or restricted contribution counts as anonymous activity only;
- clearly distinguish repo-centric REST data from GraphQL contribution-calendar data and approximate fallback data.

---

## 13.1. OAuth token source rules

GitPulse uses these GraphQL token sources in priority order:

1. OAuth session token loaded from `sessionStorage`.
2. Advanced manual development token stored in memory.
3. No token, which means demo or approximate contribution fallback.

The OAuth token is not part of `GitPulseDataset` and must not be serialized into generated data. Disconnecting OAuth clears the session token and leaves REST/demo data intact.

---

## 14. Stage 3 audio mapping

Stage 3 maps normalized contribution data into a deterministic Tone.js loop with these rules.

### Primary source selection

- use `GitPulseDataset.contributionCalendar.days` when available;
- if no merged contribution calendar exists, fall back to normalized approximate activity data derived from `GitPulseDataset.days`;
- do not make live GitHub API calls from the audio engine.

### Timeline range

- use the full contribution calendar range;
- sort dates ascending before sequencing;
- preserve zero-contribution days and fill missing dates inside the selected range with zero-contribution days;
- map one contribution day to one sequencer step;
- each bar contains 4 quarter-note steps, so each step represents one day.
- calculate loop bars with `Math.ceil(stepCount / 4)`;
- use quarter-note ticks for the current cue and both loop boundaries so they stay on the same days when the tempo changes.

### Playback visual alignment

- `useAudioPattern` should provide the shared pattern used by playback UI and the Tone runtime;
- the contribution media bar renders the same ordered steps that are passed to the audio engine;
- the preview pairs the heartbeat monitor and Play control on the first screen, with the contribution grid and timeline beneath the account lookup;
- the default loop/reset start is the first audio step where `contributionCount > 0` or `intensity > 0`;
- if every step is quiet, the default loop/reset start is step `0`;
- clicking a media segment or contribution grid tile cues the current playhead without changing the loop/reset start or autoplaying;
- Skip Back and Skip Forward move the current playhead by exactly one contribution day/step and clamp at the first and final steps;
- `Pause` stops audible playback while preserving the current playhead for the next `Play`;
- `Stop` clears scheduled playback and resets the current playhead to the first active loop/reset start;
- `Reset` returns the current playhead to the first active loop/reset start;
- the media bar playhead advances one step at a time through the scheduled `onStep` callback;
- the main contribution grid may highlight the matching `date` while playback is active;
- the main contribution grid may separately highlight the selected/current playhead date while stopped;
- the active grid tile should be brought into view inside the scrollable contribution map while playback is active;
- stopping playback clears the active grid date but keeps the current playhead visible.

### Stage 4.2 analyser bridge

- Stage 4.2 adds a passive analyser tap on the shared Tone output path;
- the analyser reads the actual audio output path where safely possible;
- the analyser exposes waveform, normalized frequency bytes, RMS, and approximate bass/mid/treble energy;
- the analyser does not call `Tone.start()`, start playback, seek, or change loop semantics;
- Stage 4.2 does not bind analyser output to the visual field yet.

### Stage 4.3 heartbeat visual binding

- Stage 4.3 now receives timestamped instrument-attack events directly from the audio engine; the passive analyser remains available for diagnostics;
- every scheduled hit is represented, including subdivisions within a contribution day; simultaneous voices are combined, while quiet steps and muted playback produce no new spikes;
- each reading starts at its scheduled audio-context time with a velocity-based peak and a finite 140 ms recovery, retriggered immediately if another hit arrives;
- a bounded 120 Hz sample history preserves previous readings; elapsed time scrolls the four-second window right to left, with new data at the right edge;
- sustained sound does not continuously regenerate spikes, and old readings finish scrolling offscreen after playback stops;
- Pause freezes the visual clock and cancels future hits; Play resumes the clock without a wall-time jump and retains the current contribution-step resume behavior;
- the activity tile and visual events use the same audio clock; the trace represents note attacks rather than the raw waveform or additional effect echoes;
- instrument racks are muted and disposed on pause/stop to cancel scheduled voice attacks and effects, then rebuilt for Play; mixer previews are disabled while paused;
- amplitude is capped at `1.28` normally and scaled by `0.52` for reduced motion, with additional viewport-height protection;
- analyser debugging is opt-in; unavailable browser storage disables diagnostics without interrupting snapshots;
- the baseline is stationary and exactly zero between readings; the visual rig does not drift;
- only the writing end has reactive glow; historical readings retain their shape and styling;
- reduced-motion mode uses a slower six-second window, smaller spikes, and no writing-end glow;
- resizing fits the trace to the current viewport without resetting its history; geometry buffers are updated directly in the render loop;
- long gaps between render frames expire old history without synthesizing missed readings.

### Rhythm mapping

Stage 3 uses the normalized `intensity` field directly:

```text
0 -> rest
1 -> kick / pulse
2 -> kick + hat
3 -> kick + snare/clap + hat
4 -> kick + snare/clap + hat + accent fill
```

The mapping is deterministic for the same normalized dataset and mood settings.

Stage 3.3B adds the Pulse Mixer:

- Pulse Mixer maps activity intensity, not commit, pull request, issue, or review event types;
- intensity `0` remains a quiet/rest step;
- intensities `1-4` resolve to mood-specific sound roles;
- Futuristic defaults are:
  - `intensity1 -> pulse-blip`
  - `intensity2 -> kick-hat`
  - `intensity3 -> kick-snare-hat`
  - `intensity4 -> bright-lead-hit`
- mapping settings live in Zustand memory only for now;
- preview sounds are triggered only by explicit user clicks and do not start the main transport,
  move the playhead, or change the active media step;
- other moods currently reuse the Futuristic instrument implementation while keeping their own
  configurable mappings and BPM defaults.

### Futuristic arrangement

The default Futuristic parts follow a four-bar progression in A minor, beginning on the first active day. Each active day plays a note from the recurring motif. Denser activity brings in bass, kick, offbeat hats and backbeat snare. Chords enter on the first moderately active beat in a bar, and the busiest days can add a syncopated bass note and a melodic answer.

The arrangement keeps quiet days in the calendar without starting new notes on them. Existing releases and echoes can carry into a rest. The Pulse Mixer replaces an intensity’s arranged part when a different sound is selected. Preview buttons audition the chosen sound on its own.

The synth palette combines a centred octave-down sine with detuned saw bass, light saturation on the bass and square-wave lead, and filtered saw pads widened by stereo chorus. The kick, drum timing, note pattern, tempo and data mapping are unchanged from the approved cadence.

### Mood and tempo behavior

- `Futuristic` is the fully tuned Stage 3 sound preset;
- other mood labels may reuse the same engine for now;
- Futuristic defaults to `118 BPM`;
- documented future defaults are:
  - Playful `126`
  - Epic `92`
  - Lo-fi `84`
  - Glitch `132`
  - Ambient `70`
- BPM remains clamped to `60-160`;
- mood changes apply their default BPM unless the user has manually changed BPM;
- user BPM changes set the override flag and are preserved across mood changes;
- resetting BPM restores the current mood default and clears the override flag.

### Volume behavior

- UI volume range is `0-100%`;
- internal master gain is tuned so 50-60% app volume is comfortably audible;
- Stage 3 uses a limiter-backed master path to keep 100% volume strong without harsh clipping;
- near-silent output should still be possible at low slider values.

### Browser audio safety

- browsers require a user gesture before audio playback;
- Stage 3 playback starts only after a `Play` click calls `Tone.start()`;
- playback can start from the current playhead step and should continue to the final pattern step before looping back to the first active contribution step;
- `Pause` may be implemented by stopping the Tone transport and preserving playhead state in Zustand;
- `Stop` must halt the transport, clear scheduled events, reset the media playhead to the first active contribution step, and avoid overlapping replay loops.
- Tone Transport owns loop behaviour; Tone Sequence should not define an independent loop or loopEnd.

### Media icon assets

Stage 3.3A media controls may use custom SVG files from:

```text
src/assets/icons/media/
```

Expected filenames include:

```text
play.svg
pause.svg
stop.svg
skip-back.svg
skip-forward.svg
reset-start.svg
settings.svg
volume.svg
mute.svg
```

`skip-forward.svg` is the forward-facing partner to `skip-back.svg` and should preserve the same viewBox and fill/stroke style. The UI should remain functional with `lucide-react` fallback icons if a custom media SVG is unavailable.

---

## 15. Testing expectations

Stage 2.5 tests should continue to cover:

- intensity calculation;
- GraphQL contribution normalization;
- missing-user handling;
- calendar merge logic;
- preserved `perIdentityCounts`;
- preserved `sourceUsernames`;
- filled missing days;
- `mixed` data-source determination;
- total-contribution recalculation.

Stage 3 audio tests should cover:

- using the full contribution calendar range;
- filling missing dates inside a range with quiet steps;
- sorting dates before sequencing;
- intensity-to-rhythm mapping;
- mood-specific Pulse Mixer state and intensity-to-sound-role mapping;
- dynamic bar calculation from step count;
- active-step and peak-count calculations;
- mood default BPM behavior;
- user BPM override behavior;
- active audio step reset behavior;
- first-active loop start/current playhead behavior;
- first-active default playback start with quiet-step fallback to step 0;
- one-step skip clamping at the first and final steps;
- media segment and contribution tile click-to-cue behavior;
- pause preserving the playhead and stop resetting to the first active contribution step;
- media bar mapping from audio pattern steps to visible timeline segments.

Existing Stage 2 REST tests and the app smoke test should continue to pass.

---

## 16. Known limitations

Current intentional limitations:

- no AI-generated audio;
- no downloaded samples;
- no per-account audio layers;
- no export, recording, or MIDI output;
- Stage 4.1A provides the calm idle signal shell, Stage 4.2 adds the analyser bridge, and Stage 4.3 binds the heartbeat surface to shaped live audio output without adding repo/data-driven visual mapping yet.
