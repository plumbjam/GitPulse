# T-004: Tune Futuristic and verify playback

## Status

Complete. The owner listened to and approved the revised Futuristic mix on 2 December 2026. Assigned model **GPT-6.2 Sol · High**. Escalate to **GPT-6.2 Astra · High** if a verified timing or teardown defect spans the Tone transport, app state and heartbeat clock.

## Scope

Make the default demo soundtrack sound intentional on first play. Review the Futuristic sequencing and mix, startup, transport, and alignment between audible attacks, the highlighted day and the heartbeat.

## Exclusions

- New moods, sample packs, AI-generated music, recording, export and a replacement audio engine.

## Requirements

- Use **Tone.js and Web Audio engineering** as the playback practice. Read the [Tone.js documentation](https://github.com/Tonejs/Tone.js#tonejs), the [GitPulse data and mapping spec](../../DATA_AND_MAPPING_SPEC.md), and the engine, instruments, sequencer and audio-visual timeline tests. Schedule sound from the audio clock and keep the React render lifecycle separate from note scheduling. [Web Audio API specification](https://www.w3.org/TR/webaudio/)
- Compare the same sparse and busy Futuristic passages before and after tuning. Listen for a clear beat, distinct activity accents, suitable balance of drums, bass and lead, and comfortable default loudness. Ground each mix, envelope or density change in something heard or measured. If the baseline already meets a criterion, record the comparison.
- Preserve deterministic sound mapping, meaningful quiet days, click-to-start, the active-day cue, master volume and limiter. Verify cold start, restart after Pause, Stop, seek, mute, loop boundaries and dataset changes. Check for delayed tails, duplicate notes, abrupt volume jumps and out-of-sync highlights.
- Use isolated browser playback checks for repeatability and real speakers or headphones for the listening pass. If an authorised interactive Windows session is needed, apply **Computer Use** for operating it. Record what the listener heard and which device and browser were used.

## Expected Outcome

The first demo passage sounds balanced, the rhythm still reflects the contribution data, and transport and heartbeat behaviour are repeatable.

## Clarifying Questions

None for engineering work. Arrange real-output listening during this ticket if it is unavailable in the implementation environment.

## Acceptance Criteria

- [x] Matched sparse and busy captures document default and muted playback. The owner listened to and approved the revised mix.
- [x] The owner approved the sound after listening. Browser checks verified activity-based attacks, rests, clipping headroom and pause tails.
- [x] A first click starts playback. Pause holds the playhead and heartbeat, Resume continues from that cue, Stop clears playback, and seeks, loop wrap and dataset swaps preserve the expected alignment. Automated checks cover any specific regression fixed.

## Verification Steps

1. Run `npm.cmd test -- src/audio src/visuals src/components/visualiser/ContributionMediaBar.test.tsx src/store`.
2. Exercise the production build in a real browser from cold load. Play two selected demo ranges at the same output level on both revisions. Record playback onset, the audible mix, the transport states and visual alignment.
3. Confirm the release candidate passes `npm.cmd run build`, and attach test results and listening notes to this ticket. If listening is unavailable, leave that criterion open for recorded human verification.

## Implementation Notes

E3 estimate — cross-file, medium risk, medium confidence until listening. Start with baseline listening and targeted engine tests. Prefer the smallest tuning change supported by that evidence.

### Tuning review on 2026-12-02

- The comparison baseline was `8e4c235`. Match the two 12.6-second captures at the default 58% volume. The sparse passage starts on 2 May 2025 and contains 8 active days in 24 steps. The busy passage starts on 25 November 2025 and contains 13 active days in 24 steps.
- The baseline busy seek started three days early in Chromium. The first PCM sample over the measurement threshold arrived 2.17 seconds into that capture. The tuned playback began on 25 November and produced audio at 0.17 seconds. Transport positions and loop boundaries now use musical ticks.
- The tuned sparse and busy captures peaked at −12.12 and −10.72 dBFS respectively, with zero clipped samples. Measured time above −42 dBFS RMS in 50 ms windows grew from 1.45 to 3.35 seconds in the sparse clip and from 2.60 to 5.80 seconds in the busy clip. The full-volume busy check peaked at −6.10 dBFS with zero clipped samples. The cold muted capture peaked below −65 dBFS.
- The A-minor arrangement uses recurring plucks, filtered bass, backbeat percussion and restrained chord layers. The lead now uses a single effects path. The echo follows tempo and the limiter stays in the output path.
- Isolated Chromium verified first Play, exact cue starts, zero captured output on Pause and Stop, a frozen heartbeat during Pause, resume from that day, muted playback, loop wrap at 160 BPM and clean replacement after a mocked GitHub lookup. The concurrent browser run timed out at a cue check. The isolated rerun passed and a separate 12-start check at 60, 118 and 160 BPM found zero wrong cues.
- Lint, formatting, both typechecks, the production build and 145 tests across 21 files passed under Node 22. The targeted suite passed 102 tests. The existing deferred visual bundle warning remains.
- Review WAV recordings are available for both passages before and after tuning. The owner’s approval applies to the subsequent retro-electronic retune. The earlier captures remain available for comparison.

### Retro-electronic retune

- The owner kept the cadence and requested a stronger bass, greater width and a more pronounced synthesizer character. The changes are confined to instrument tone and effects. The notes, date-to-part mapping, BPM and transport are unchanged.
- The revised bass layers a centred octave-down sine with three detuned saws. The saw bass and square lead run through light saturation. The pad uses filtered saws and stereo chorus, with a slightly longer room tail.
- At 58% volume on the same two 12.6-second demo passages, 25–145 Hz RMS increased by 8.0 dB in the sparse opening and 8.7 dB in the busy passage versus the clean tuning. The full-volume busy capture peaked at −6.26 dBFS with zero clipped samples. The post-Pause capture returned to digital silence.
- The production build, lint, formatting and Worker typecheck passed. All 145 tests passed in the isolated rerun after one test timed out during capture. The clean and revised 58% WAVs are available for direct comparison. The owner confirmed they listened to and liked the revised tones and approved the mix. The playback device was unspecified.

## Documentation Impact

The [data and mapping spec](../../DATA_AND_MAPPING_SPEC.md) and [README](../../../README.md) describe the arrangement. The owner’s listening approval is recorded above.
