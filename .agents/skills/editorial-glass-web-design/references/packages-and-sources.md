# Packages, references and provenance

## Decision table

| Option                                                    | Use when                                                                   | Avoid/considerations                                                                                                                           |
| --------------------------------------------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| HTML/CSS + browser JS                                     | One-off page, prototype, simple navigation/disclosures                     | Default: no build step, no third-party dependency.                                                                                             |
| Existing React/TypeScript/Vue/etc.                        | Project already uses it or user selected it                                | Preserve existing tooling and design system. A static HTML page does not need a framework by default.                                          |
| Tailwind CSS                                              | Existing project already uses it or its utility model fits and is approved | Optional; tokens and CSS work without it. Check current docs and project version before configuring.                                           |
| Native CSS transitions, WAAPI, IntersectionObserver       | Small interaction/reveal effects                                           | Respect reduced motion, progressive enhancement, and lifecycle cleanup.                                                                        |
| Lenis smooth scroll                                       | Specifically requested and genuinely beneficial on a marketing page        | Optional; can conflict with user scroll expectations, nested scrollers and reduced motion. Do not add to a chat UI by default.                 |
| Framer Motion / Motion, GSAP or another animation library | Project already uses it or a demonstrated need exceeds native capabilities | Not required; review license, cost, performance, accessibility, compatibility and install approval. Don't infer the reference site used these. |
| Inter / Geist / other fonts                               | Brand permits or project already supplies them                             | System fonts work offline. Verify font license, hosting, performance and privacy; don't silently use a remote CDN.                             |

**Policy:** This skill bundles no third-party packages and requires no npm install. Ask for the applicable approval before adding/installing dependencies, remote assets, plugins, or external services; inspect the target project's lockfile and versions before proposing changes. Do not use historical versions found on a reference site as current recommendations or copy them into the user's project. User-supplied environment and policy constraints win.

## Sources and evidence

Reference site, inspected 2026-11-27: https://overton.cloud/ . The associated vault research note is `Misc/Research/Overton Website - Design and Implementation Research.md` when available. It documents 41 discovered HTML pages, desktop first-view screenshots, selected interaction checks and caveats. Source data are historical observations; exact asset names and versions can change. Avoid asserting unverified server architecture or copying third-party design assets.

- Skill authoring and folder conventions: https://hermes-agent.nousresearch.com/docs/developer-guide/creating-skills
- CSS reduced motion: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion
- Tailwind installation and supported integrations: https://tailwindcss.com/docs/installation
- Lenis upstream docs and licensing: https://github.com/darkroomengineering/lenis
- WCAG 2.2 contrast explanation: https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum (source linked for follow-up; automated retrieval was blocked during skill creation).
- HTML `<dialog>`: https://developer.mozilla.org/en-US/docs/Web/HTML/Element/dialog
- HTML `<details>`: https://developer.mozilla.org/en-US/docs/Web/HTML/Element/details

These links are references, not a requirement for network access. Confirm current documentation and licenses when making an actual dependency decision.
