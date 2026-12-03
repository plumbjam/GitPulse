---
name: editorial-glass-web-design
description: 'Use for modern editorial and glass web design.'
version: 1.0.0
author: Chip (Hermes Agent)
license: Unlicensed
metadata:
  hermes:
    tags: [web-design, frontend, html, css, editorial, glass, motion, responsive, accessibility]
    related_skills: [sketch]
---

# Editorial glass web design

Create a distinctive, polished website, page, or application inspired by the _principles_ in the Overton design research: editorial hierarchy, restrained translucent surfaces, strong imagery, generous rhythm, purposeful motion, and human content. Adapt the ideas to the user's brand and task. Do not copy Overton's text, logos, images, identity, exact composition or downloaded assets.

## When to use

Use for a modern, premium, clean, editorial, glassy or subtly animated website/HTML page; a responsive landing page; or applying this design language to an application UI. For research-only, document findings rather than building. If the user asks for mockup comparisons, load `sketch` and follow its 2–3-variant workflow. If a direction is already chosen, build the requested artifact rather than manufacturing variants.

## Route to supporting files

- `references/design-system.md` — visual grammar, tokens, composition, marketing vs. app adaptations.
- `references/interaction-recipes.md` — glass, mobile navigation, disclosure, reveals, carousels, reduced motion and failure modes.
- `references/packages-and-sources.md` — optional package choices, official docs, source provenance and approval boundary.
- `references/verification.md` — viewport, interactions, accessibility, performance, privacy and reporting checklist.
- `templates/editorial-starter.html` — original standalone example, working offline with no external dependencies. It is a starting point, not the finished design.
- `scripts/check_static.py` — dependency-free HTML smoke checks; not an accessibility audit.

Use `skill_view` to load only the relevant reference files. Hermes exposes the absolute skill directory; portable terminal examples use quoted `"${HERMES_SKILL_DIR}"` when available. Other agents should use the folder containing this file.

## Workflow

1. **Understand the task:** identify audience, user's primary action, brand, tone, expected states, target devices and whether this is marketing, a document, or a working application. Inspect the existing project/stack and preserve its conventions. Use the user's existing requirements instead of re-interviewing them; only clarify material unknowns.
2. **Choose a design stance:** define a small palette, type scale, spacing rhythm and accent; establish the hierarchy, one obvious action, meaningful imagery and one distinctive detail. Make it feel like the user's product, not a reskinned reference. Use real approved material or realistic synthetic content, never private content in public demos.
3. **Choose the leanest implementation:** vanilla HTML/CSS for a self-contained page, the existing framework for a project, native HTML for simple interactions. Reuse existing dependencies. Packages such as Tailwind, animation libraries or Lenis are optional trade-offs—not prerequisites. Do not install dependencies, add external CDNs/fonts, change the stack, publish or expose private data without the applicable approval.
4. **Build the actual artifact:** semantic HTML, reusable tokens/components, responsive layout, visible keyboard focus and complete user-requested interactions. Include meaningful hover, pressed, open, loading, empty and error states where applicable; never imply a demo form or button has a backend if it does not. Prioritise legibility and usability over visual effects.
5. **Add motion progressively:** keep content visible by default; animate opacity/transform only as enhancement. Respect `prefers-reduced-motion`, provide solid-color glass fallbacks and avoid hijacking scroll in chat or app interfaces. Ensure content works with JavaScript disabled and on unsupported animation features where feasible.
6. **Exercise and inspect:** run applicable build/tests; open the actual artifact in an isolated browser, visually inspect desktop and narrow screen and verify the requested interactions, focus, reduced motion and overflow. For the starter, run `python "${HERMES_SKILL_DIR}/scripts/check_static.py" "${HERMES_SKILL_DIR}/templates/editorial-starter.html"` using an available Python executable. This checker supplements, never substitutes for, browser tests.
7. **Deliver honestly:** link the actual output, state what was genuinely tested and any blocked checks or placeholder functionality. Never claim accessibility conformance or performance without the required tests.

## Design guardrails

- Glass is for selected navigation/overlays, not the background behind long text; use an opaque fallback and test contrast over real content.
- Use fluid typography (`clamp`) and bounded widths; marketing headlines can be dramatic, whereas dashboards need dense, scannable content and stable panes.
- Preserve natural focus order; use links for navigation, buttons for actions and native `details`/`dialog` where appropriate. Ensure controls visibly respond and work without a mouse.
- Keep motion decorative and interruptible. Avoid auto-playing or moving content without appropriate control; test reduced motion and avoid motion-triggered hidden content.
- Don't fabricate testimonials, clients, prices, statistics, delivery promises, analytics or submissions. Label demo data and inert flows.
- Do not use the user's desktop or browser profile without permission. Use isolated/headless preview; user controls their own computer.

## Provenance

Derived from the user's public-reference research of https://overton.cloud/ on 2026-11-27. The research is an inspiration and evidence source, not a license to reproduce assets. Original reusable code in this skill is an independently authored example; adapt and validate it for the target project. The reference site's observed package versions are historical observations, not recommended version pins.
