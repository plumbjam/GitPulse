# GitPulse style guide

## Product voice

Use plain, short labels that name the action and its effect. Lead with Play, username lookup and date cueing. Identify demo, verified calendar and estimated input clearly. Use the same terms in the grid, player and error states.

## Visual design

- Use a dark studio surface, cyan controls and restrained pink highlights. Give the heartbeat and transport visual priority. Keep body text and interactive states legible over their surfaces.
- Keep Play and the first visible playback controls close to the heartbeat on desktop and mobile. Put lookup, calendar and insights in that order below the player.
- Preserve visible keyboard focus, native button semantics and labelled icon-only controls. The date grid and timeline each use a single entry tab stop with arrow-key navigation and Enter to cue.
- Limit horizontal overflow to the calendar and timeline scrollers. Keep mobile controls reachable at 360 px and let names and errors wrap.
- The heartbeat traces instrument attacks. Use a stable baseline, preserve elapsed history and reduce spike size and glow under reduced motion. Keep the static fallback usable when WebGL is unavailable.

## Sound

Futuristic is the tuned release preset. Use the approved electro-synth direction: a centered sub, detuned saw bass, a saturated square lead and wide filtered pads. Keep the drum cadence and quieter calendar days audible as movement and space in the arrangement. Reserve fills for strong activity. Use the limiter and test at the default volume as well as lower and higher settings.

Start audio on Play or an explicit sound preview. Pause preserves the current cue, while Stop resets to the first active day. Visually review the instrument and listen through real output before signing off on changes. [Data and audio mapping](DATA_AND_MAPPING_SPEC.md) · [Futuristic listening record](project/tickets/T-004-tune-and-verify-playback.md)
