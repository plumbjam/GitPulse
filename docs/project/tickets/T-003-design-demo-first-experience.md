# T-003: Make the demo the first thing visitors can play

## Status

Proposed. Depends on T-002. Run with **GPT-6.2 Sol · High**. Use **GPT-6.2 Astra · High** for a design review if the same hierarchy fails on desktop and mobile after a focused iteration.

## Scope

Polish the first visit, responsive layout, accessible player navigation, demo-to-live handoff and critical assets using the existing React, Vite and Tailwind stack.

## Exclusions

- Production OAuth, audio retuning, framework migration and a separate marketing site.

## Requirements

- Apply the user-supplied **editorial-glass-web-design** skill from `.agents/skills/editorial-glass-web-design/SKILL.md` and read its design system, interaction recipes and verification references. Use the local copy from the original workspace if the release checkout omits it. Retain GitPulse’s cyan and magenta identity, use selective translucency with an opaque fallback, and give the live heartbeat, contribution signal and Play control a clear visual priority. Use GitPulse assets and synthetic demo data.
- Apply **Vercel React Best Practices** for applicable React guidance on state subscriptions, rerenders and bundle boundaries. Use **UI UX Pro Max** as a secondary review for hierarchy, responsive spacing, touch targets and accessibility. Approved local copies or their published guidance are sufficient. Skip installation when the relevant guidance can be read directly. [React skill](https://github.com/vercel-labs/agent-skills/tree/main/skills/react-best-practices) · [UX skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)
- Preload a clearly labelled demo with a single **Play demo** action and a visible heartbeat. Playback and previews require a user gesture. Show a username action close to the player. Move detailed mixing and insights lower, remove development-stage labels and surface the tuned Futuristic preset.
- On the first successful real lookup, replace synthetic demo identities with the live dataset. A failed lookup retains the playable demo and shows a recoverable error. Additional real accounts can merge. Changing datasets must leave the player in a coherent state. Label repo-push estimates and hide sign-in and manual token entry in the public preview.
- Give calendar and timeline controls a short keyboard path with meaningful focus, labels and day-cue access. Preserve narrow-screen scrolling inside the calendar. Respect reduced motion and provide a usable WebGL fallback.
- Compress the existing branding images, add a favicon and defer heavyweight visual code when it can load without delaying the player or shifting the layout. Add a page description and social preview metadata. Use GitPulse assets or an instrument capture for the preview image and README screenshot.

## Expected Outcome

Visitors understand GitPulse and can start the demo immediately on desktop or mobile, then switch to public GitHub data.

## Clarifying Questions

None. The supplied design skill and existing brand establish the direction.

## Acceptance Criteria

- [ ] At 390 × 844 and 1440 × 900, the first viewport shows the product name, a visible heartbeat surface and an operable demo Play action. At 320 px and 390 px the page has no horizontal overflow outside the intended calendar scroller.
- [ ] Demo, lookup success, multi-account merge, empty or error states and rate-limit recovery work. Demo and estimated activity are distinguishable. Playback has no autoplay.
- [ ] Keyboard users reach Play, core controls and the username action without tabbing through a year of data. Day and cue selection remain available from the keyboard. Focus, contrast, reduced motion and the static visual fallback are checked.
- [ ] Compare production asset bytes and first render with the working baseline. The two branding images no longer account for roughly 2.67 MB. Document any first-load visual code that remains and the reason. The favicon and social preview image use valid release paths.

## Verification Steps

1. Build and open `/GitPulse/` in isolated Chromium with [Playwright](https://playwright.dev/docs/accessibility-testing). Capture desktop and mobile views in idle and playback states.
2. Exercise keyboard and touch play, the calendar and timeline, reduced motion, forced WebGL fallback, synthetic GitHub success and failure, and replacement of demo data. Check for page errors.
3. Run `npm.cmd test -- --reporter=dot`, `npm.cmd run build` and compare `dist` asset sizes and initial network requests.

## Implementation Notes

E3 estimate — cross-file, medium risk, high confidence. Start with the first screen and dataset handoff. Use the actual player in the design pass. The baseline has a 1.24 MB main JavaScript chunk before gzip and hundreds of keyboard stops on the demo timeline.

## Documentation Impact

Update the [README](../../../README.md), [style guide](../../STYLE_GUIDE.md) and data guide where the preview behavior changes. Attach before-and-after captures to the implementation handoff.
