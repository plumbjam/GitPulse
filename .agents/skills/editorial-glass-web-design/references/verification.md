# Verification and quality gates

Static checks are necessary, not sufficient. Run the project's real tests and inspect the actual rendered artifact. An agent must report real tool results and list anything it did not test.

## Visual checks

- Open in an isolated browser/profile; never control the user's active desktop without permission.
- Inspect at least a wide desktop and a 320–390px mobile viewport; add tablet and long-content states where the layout warrants it. Check zoom and responsive resizing.
- Check hierarchy, spacing, cropping, consistent radii, alignment, legibility, focus visibility and visual balance. Look at below-fold content, not only the hero.
- Check no unintended horizontal scrolling (`document.documentElement.scrollWidth <= document.documentElement.clientWidth`, accounting for intentional scroll containers). Check long text and enlarged text.
- Check the actual screenshot; valid HTML or computed styles alone are not proof of visual quality.

## Interaction and accessibility

- Test each visible primary action and all user-requested flows. Identify real vs. demo functionality; never submit someone else's contact form.
- Exercise menu open/close, links, FAQ/disclosure, dialogs, filter controls and keyboard focus where present. Check Enter, Space, Escape and focus return according to the actual pattern.
- Check accessible labels, logical headings, image alternatives and focus indicators. Test contrast against actual composited backgrounds; aim for WCAG 2.2 AA appropriate to content, including 4.5:1 normal text and 3:1 large text with the standard's exceptions. Verify controls, focus and non-text contrast separately. This list is not proof of conformance.
- Emulate `prefers-reduced-motion: reduce` before load, and change it during use. Confirm essential content stays visible and moving decoration stops/reduces. Check JavaScript disabled and unsupported feature fallback where relevant.
- With a fixed header, confirm anchored headings aren't obscured; check zoom and text enlargement do not obscure controls.

## Performance and trust

- Test initial render, image sizing/alt, layout shift, large collections and target device responsiveness; profile rather than assuming scores.
- Check actual loading, empty and error states, failure messaging and data provenance. In private apps, do not send private content to an unapproved provider or store it in public fixtures.
- Run a static smoke check for an HTML artifact where Python is available:
  `python "${HERMES_SKILL_DIR}/scripts/check_static.py" path/to/page.html`.
  The checker only checks a few syntactic/content markers. It does not evaluate colors, actual layout, working behavior or WCAG compliance.
- Report exactly what was tested, viewport sizes, browser, test results, and what remains unverified.
