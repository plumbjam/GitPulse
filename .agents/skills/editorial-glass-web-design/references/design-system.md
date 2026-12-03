# Design system: editorial clarity + restrained glass

## The transferable idea

Build hierarchy first. One dominant idea, concise supporting text, clear primary action, then proof or useful detail. Use a consistent grid and visual grammar with enough variation between sections to avoid a cloned template. Premium feel comes from good alignment, type, content and pacing—not from blur alone.

## Brand and art direction

1. Choose 3–5 adjectives, a primary action, a distinctive visual anchor and what the user must trust.
2. Establish original typography and imagery. Prefer supplied/approved assets; use synthetic imagery or CSS illustrations in demos. Respect licenses and never reuse the reference site's assets or copy.
3. Create a small token system: `--surface`, `--surface-raised`, `--ink`, `--muted`, `--line`, `--accent`, radius, shadow, content width and type/space scales. Select accent values to suit the brand; do not make amber obligatory.
4. Create contrast between dark and light sections and between large visuals and quiet text. Reuse visual primitives, not entire compositions.
5. Use realistic and truthful copy. Label fabricated demo names, metrics and imagery as fictional; production claims require evidence.

## Evidence from reference site (27 Nov 2026)

- Warm off-white/light grey, near-black text and one amber accent create focus. Observed reference tokens included `#111111`, `#ededea`, `#f6f5f1`, `#0b0b0a` and `#ffac03`—these document the research, **not required output values**.
- Variable Inter was used for body/display; Geist Mono appeared in the delivered font resources. Select type for the target brand; system fonts are a dependency-free option.
- At the tested 1440 × 1000 desktop viewport the reference homepage H1 measured 108px, while Services/Work used 84px. These are measurements of one site, **not app defaults**.
- The tested navigation used a translucent white container with 16px corners, 24px blur, a fine border and inset highlight. Recreate the layered idea with your own values, and provide an opaque fallback.
- See https://overton.cloud/ and the public research note if available. The homepage, Work, Services and article pages informed the principles; the whole product experience was not exhaustively audited.

## Starting ranges, not hard rules

- Content width: approximately 68–82rem with fluid side gutters.
- Vertical section spacing: `clamp(4rem, 8vw, 8rem)`; reduce for information-heavy pages.
- Display size: `clamp(2.7rem, 6vw, 6.5rem)` for a marketing hero; much smaller for application content. Test long translated strings and mobile.
- Keep body copy comfortable: typically 1rem or above, line-height roughly 1.5–1.65; use a constrained reading measure.
- Distinguish surface elevation with borders and subtle shadow before adding blur. Use one focal accent sparingly.
- For cards, generous padding, coherent radius and clear image aspect ratio are usually more useful than decorative icons.

## Pattern map

| Problem        | Marketing page                             | Information-dense application                          |
| -------------- | ------------------------------------------ | ------------------------------------------------------ |
| First action   | Hero + primary/secondary action            | Search/composer or primary workflow first              |
| Navigation     | Floating header, collapsible menu          | Stable toolbar and purposeful rails/drawers            |
| Proof          | Project/story cards, original screenshots  | Evidence/source cards, dates and status                |
| Content rhythm | Large type and generous section breaks     | Consistent spacing, stronger data density              |
| Glass          | Navigation and lightweight overlays        | Restricted to toolbar/overlay; opaque reading surfaces |
| Motion         | Reveal and deliberate hover                | Fast feedback; avoid moving chat timelines             |
| Trust          | Identified owner and truthful case context | Provenance, incomplete-data status and privacy         |

## Specific application for TEAMS Recall

If and only if that project is the requested target: maintain its agreed search-first, dark-glass React/TypeScript UI and local Python/SQLite design. Show citations and original conversation context; visible incomplete imports, disconnected-drive state and inaccessible files are essential UI, not polish to omit. Synthetic fixtures for public previews; no private data to hosted providers without employer approval. Do not apply a marketing-sized hero to the chat workspace.
