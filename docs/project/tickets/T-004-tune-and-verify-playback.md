# T-004: Tune Futuristic and verify playback

## Status

Proposed. Depends on T-003. Run with **GPT-6.2 Sol · High**. Escalate to **GPT-6.2 Astra · High** if a verified timing or teardown defect spans the Tone transport, app state and heartbeat clock.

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

- [ ] Listening evidence covers the same sparse and busy demo passages on the comparison and release candidate, including default and muted volume. Record observations, changes and any remaining audio limitations.
- [ ] The listener hears a clear pulse on active days, intentional quiet on inactive days, and no audible clipping, unexpected tails or duplicate playback in the tested passages. If an output capture is available, record its peak and inspect for clipping.
- [ ] A first click starts playback. Pause holds the playhead and heartbeat, Resume continues from that cue, Stop clears playback, and seeks, loop wrap and dataset swaps preserve the expected alignment. Automated checks cover any specific regression fixed.

## Verification Steps

1. Run `npm.cmd test -- src/audio src/visuals src/components/visualiser/ContributionMediaBar.test.tsx src/store`.
2. Exercise the production build in a real browser from cold load. Play two selected demo ranges at the same output level on both revisions. Record playback onset, the audible mix, the transport states and visual alignment.
3. Confirm the release candidate passes `npm.cmd run build`, and attach test results and listening notes to this ticket. If listening is unavailable, leave that criterion open for recorded human verification.

## Implementation Notes

E3 estimate — cross-file, medium risk, medium confidence until listening. Start with baseline listening and targeted engine tests. Prefer the smallest tuning change supported by that evidence.

## Documentation Impact

Update this ticket with the listening record. Update the [data and mapping spec](../../DATA_AND_MAPPING_SPEC.md) and [README](../../../README.md) if users will hear or operate the player differently.
