# MELO Stage 7 — Stage 1: Design System

## Scope

Established the shared visual tokens and applied them to the existing interface without starting the navigation or page redesign. The React components, library schema, YouTube integration, and player lifecycle were not changed.

## Design system

`src/index.css` now defines shared typography, line-height, spacing, motion-duration, radius, surface, border, text, pastel-accent, status, shadow, and decorative-wash tokens. Light and dark themes use the same semantic token names, with distinct charcoal surfaces and muted pastel accents in dark mode.

`src/App.css` applies those tokens to existing navigation, headings, buttons, icon buttons, inputs, cards, playlist controls, dialogs, notifications, and player surfaces. It standardizes control focus/disabled/active states, button sizing, card radii, and reduced visual effects. The fixed background wash no longer uses a full-screen blur, and the top bar, modal backdrop, and player surfaces no longer use backdrop blur. The duplicate reduced-motion rule and conflicting theme rules for buttons, headings, icon buttons, accent icons, and warnings were consolidated.

The existing first-paint theme bootstrap and `melo.theme.v1` preference key are unchanged. No LocalStorage library schema, saved songs, playlists, or YouTube iframe behavior was changed.

## Files changed

- `src/index.css` — shared design tokens, global focus treatment, and reduced-motion behavior.
- `src/App.css` — token-backed styles for existing controls, surfaces, themes, and player presentation.
- `README.md` — link to this implementation report.
- `docs/STAGE_7_STAGE_1_REPORT.md` — implementation and verification record.

## Verification performed

- `npm test` — 56 tests passed across 11 files.
- `npm run build` — TypeScript project checks and Vite production build passed.
- `npm run lint` — passed.
- Opened the local app in Microsoft Edge at 402 × 684 CSS pixels. Visually inspected the Home screen in Light and Dark themes. Both themes rendered their expected backgrounds and pastel accents; the viewport had no horizontal overflow.
- Verified theme preference bootstrap with Light and Dark stored preferences, then removed the test preference to restore the browser's original System setting. The host resolved System to Dark. The browser reported that reduced motion was not enabled, so its visual effect was not manually emulated.

## Remaining verification

Physical Android, tablet, desktop, other mobile widths, keyboard-only navigation, and reduced-motion emulation were not tested as part of this design-system stage. No screenshots were added to the repository.

## Stage boundary

This completes Stage 1 only. Navigation hierarchy, page composition, search/library/playlist redesign, and player behavior remain unchanged for review before Stage 2.
