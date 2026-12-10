# GitPulse data and playback

## Calendar sources

| Source                    | Use                                                                                                                            |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Demo                      | Bundled synthetic activity for two profiles. The first successful lookup replaces the demo.                                    |
| Public GitHub calendar    | Verified daily counts and display levels from the Worker when configured. Counts can differ slightly from the profile display. |
| Signed-in GitHub calendar | The consenting viewer's own calendar, using the same date window.                                                              |
| Estimated activity        | Weighted recent repository-push dates for builds without the public calendar Worker.                                           |
| Combined activity         | Day-by-day sum across unique identities. Mixed input retains a mixed source label.                                             |

The [public Worker](../worker/README.md#public-calendar-setup) returns the latest 365 UTC days with leading dates through the start of the first week. It checks that each date appears once and counts match GitHub's totals. A single account's grid uses GitHub display levels. Combined tiles use the intensity calculated from the sum. A failed lookup leaves the current playable view available. The public Worker can serve an eligible stale snapshot with the original verification time or report unavailability so the demo remains available.

Repository metadata and languages come from separate public REST requests. The initial lookup uses the profile and repository list. Language detail is optional and samples recent repositories within its own rate budget. [REST and parity decisions](project/DECISION-LOG.md)

## Normalize and merge

Keep `GitPulseDataset` and its `contributionCalendar` as the shared data contract between UI, audio and visuals. Normalize dates to `YYYY-MM-DD`, retain each identity's count and source, and validate the counts. When merging, fill gaps with zero-count days, deduplicate identities, sum by date and recalculate summary counts. The date grid and timeline share the resulting day series. See [domain types](../src/domain/gitpulse.types.ts), [merge rules](../src/github/githubContributionMerge.ts) and [public client](../src/github/publicCalendarClient.ts).

| Daily count | Playback intensity |
| ----------- | ------------------ |
| 0           | Rest               |
| 1           | 1                  |
| 2-4         | 2                  |
| 5-9         | 3                  |
| 10+         | 4                  |

## Playback and heartbeat

One day is one quarter-note step in a four-beat bar. The sequencer retains quiet days and uses the first active day as the default start. Cueing a day changes the playhead without starting playback or moving the loop start. Skip moves one day at a time. Pause preserves the current cue. Stop clears scheduled playback and resets to the first active day.

The Futuristic preset defaults to 118 BPM and uses an A-minor progression, with a pulse, a denser drum pattern, and lead accents as intensity rises. Quiet days start no new notes. Note releases and effects can continue into rests. The Pulse Mixer maps intensity to sound roles, and its preview requires a user gesture. Other moods share the Futuristic instrument implementation.

The heartbeat follows scheduled instrument attacks on the audio clock. Muting and quiet days stop new spikes, and recent history scrolls off after Stop. Reduced motion scales down motion and spikes. A passive output analyser supports diagnostics. See the [sequencer](../src/audio/contributionSequencer.ts), [audio engine](../src/audio/audioEngine.ts) and [style guide](STYLE_GUIDE.md).

## Data and credential boundaries

Public lookups use a GitHub App installation with zero repository grants. Anonymous private counts may appear when the GitHub user has enabled sharing on their public profile. Only eligible public snapshots enter the shared fallback cache. The signed-in Worker returns daily calendar data with `Cache-Control: no-store`, and the browser keeps that view in tab memory until disconnect, expiry, account switch or navigation. Worker secrets and GitHub access tokens stay off the Pages frontend. [OAuth details](OAUTH_SETUP.md) · [Report a security issue](../SECURITY.md)
