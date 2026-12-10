# Interaction recipes

These are implementation patterns, not copied site code. Adapt to the project and user. Native browser behaviour is the default.

## 1. Frosted surface with a real fallback

Start with an opaque surface, clear border and shallow shadow. Add transparency only where backdrop filtering is supported:

```css
.glass {
  background: #f7f6f1;
  border: 1px solid #d5d4ce;
  box-shadow: 0 10px 28px rgb(20 20 18 / 0.1);
}
@supports (backdrop-filter: blur(1px)) {
  .glass {
    background: rgb(247 246 241 / 0.88);
    backdrop-filter: blur(18px) saturate(1.3);
  }
}
```

A backdrop is variable: test every label against the actual layers and image/video behind it. If contrast cannot be guaranteed, use an opaque or more opaque surface. Do not use `opacity` on the container, which also fades its text.

## 2. Mobile navigation

Use semantic `<nav>` and a real button or native `<details>/<summary>` for the compact menu. Give buttons an accessible name; with custom JS keep `aria-expanded` in sync and use `aria-controls` only when it points to the actual controlled region. The menu must open by keyboard/touch, close as expected, not be obscured by the fixed header, and keep focus visible. If an overlay is modal, provide focus handling and Escape behaviour; do not label a disclosure as a dialog.

## 3. FAQs and dialogs

Use `<details>/<summary>` for self-contained disclosure when it meets the design. Native `<dialog>.showModal()` can handle modal semantics, but still provide a named close control, verify Escape, focus placement/return, scrolling, screen-reader support, and no-JS/fallback when required. Never implement an empty demo form as if it submitted real data.

## 4. Motion that can't hide content

All content should be visible with scripts disabled or if the observer fails. If enhancement is appropriate, observe visible content and call `element.animate()` only on intersecting elements; no default `opacity: 0` dependency. Skip the effect for reduced motion; cancel or finish in-progress motion if the preference changes. Test browsers without `IntersectionObserver` and without `Element.animate` if the project supports them.

Use short opacity/transform state changes. A starting range for UI feedback is 120–220ms; larger marketing reveals may be slower. Never block or delay input, show meaning only through motion, or assume smoother scrolling improves usability.

```css
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    scroll-behavior: auto !important;
  }
  .decorative-motion {
    animation: none;
    transition: none;
  }
}
```

Scope the override to the project's motion classes instead of killing essential state changes globally. The media query must work when the preference is set before load and when changed while open.

## 5. Horizontal media and carousel

A responsive grid is often enough. If a carousel adds value, use native overflow and CSS scroll-snap, actual controls with names, clear item counts, and visible focus. Do not trap wheel/keyboard scrolling; provide pause for auto movement, respect reduced motion and verify short/long content and touch. Prevent duplicated decorative slides from being read twice. No autoplay is the safe default.

## 6. Performance

Prefer transform/opacity to repeated geometry changes; avoid a large number of blurred layers. Size images and use responsive sources, dimensions and descriptive alternatives; lazy-load below-fold media when appropriate. Measure on the target device rather than claiming high frame rate, Lighthouse scores or Core Web Vitals based on CSS alone.
