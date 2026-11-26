# MELO Stage 7 — Stage 3 Home Redesign Report

## Summary

Redesigned only the Home page as a compact, artwork-led music-library landing page. It uses existing library data and App playback/navigation callbacks; no storage schema, player ownership, or YouTube integration was changed. A long-playlist-name layout defect discovered during viewport checks was also corrected with a minimum-width constraint so sidebar labels truncate instead of creating horizontal overflow.

## Files changed or added

- `src/pages/HomePage.tsx` — composes Home sections and derives recently played/added lists from existing library data.
- `src/components/home/HomeQuickAccess.tsx` — counted Favorites, Listen Later, Your Library, and Playlists shortcuts.
- `src/components/home/HomeSongCard.tsx` — reusable tile and row song cards with lazy artwork, fallback, and play actions.
- `src/components/PlaylistGrid.tsx` — reused playlist cards with optional create-card and open-indicator behavior; existing defaults are preserved.
- `src/App.tsx` — connects Home to existing playlist navigation and creation callbacks.
- `src/App.css` — Home layout, responsive rules, and the long-playlist-label overflow fix.
- `src/pages/HomePage.test.tsx` — focused Home data, empty-state, and artwork-fallback tests.
- `docs/stage-7-stage-3-screenshots/` — representative screenshots embedded below.
- `docs/STAGE_7_STAGE_3_REPORT.md` — this report.

## Home structure and data

1. **Welcome header:** concise “Your music, in one place” heading, supporting text, and the existing Add a song flow.
2. **Quick Access:** Favorites, Listen Later, Your Library, and Playlists. Counts come from the existing favorites, listen-later, songs, and playlists collections; shortcuts use existing navigation callbacks.
3. **Recently played:** resolves IDs in `recentlyPlayed` against library songs and preserves that playback-history ordering. Cards call the existing play callback with the history as queue context.
4. **Recently added:** copies and sorts library songs by their existing `addedAt` timestamp, showing up to five. “See all” opens Your Library.
5. **Your playlists:** shows up to four existing playlists through `PlaylistGrid`; cards open the selected playlist and the create action uses the existing playlist flow.

Empty history and library states link to Search. An empty playlist collection offers the existing Create playlist flow. No counts, songs, or playlists are synthesized by the page.

## Artwork, accessibility, and performance

Home artwork uses existing thumbnail URLs, fixed dimensions/aspect ratios, `object-fit: cover`, lazy loading, and async decoding. Missing or failed Home artwork falls back to a local icon. Playlist collage thumbnails are also lazy-loaded and hidden if unavailable. Home reads local library data without adding requests or dependencies.

Sections use semantic headings. Song cards and shortcuts are buttons with accessible names; artwork has descriptive alt text, while decorative collage images are hidden from assistive technology. Existing global focus styling and reduced-motion behavior are retained. The responsive layout avoids adding animations, virtualization, or new global state.

## Responsive behavior

The Home layout was checked at **360, 375, 390, 430, 768, 1024, and 1440 CSS pixels**. Quick Access changes from two columns on narrow screens to four on wider screens; artwork and playlist grids adapt at mobile, tablet, and desktop breakpoints. Long titles and playlist names truncate rather than expanding their containers. At each tested width, document `scrollWidth` matched `clientWidth`; no page-level horizontal overflow was observed. The desktop sidebar also remained within its width after the long-name fix.

## Verification

**Automated checks**

- `npm test` — 62 tests passed across 13 files.
- `npm run lint` — passed.
- `npm run build` — TypeScript project checks and production build passed.
- `git diff --check` — passed.

**Manual checks**

Performed in an isolated Microsoft Edge 158.0.4370.33 profile on Windows using responsive viewport emulation. Synthetic fixture data was used; the real library was not changed. Checked empty, single-song, and populated Home states; collection counts; recently played and recently added ordering; missing artwork fallback; long titles and playlist names; light and dark themes; Search/Library/collection navigation; playlist opening and creation; and the requested viewport widths. No JavaScript exceptions were observed. Expected missing-image network failures in the synthetic fixture exercised the artwork fallback.

A Home song selection created the existing player and one YouTube iframe. The same player and iframe DOM instances remained mounted while navigating to Your Library and back to Home. The synthetic video displayed the YouTube placeholder/buffering state, so successful playback of a real video, queue advancement, restricted/unavailable video behavior, and network recovery were **not** established by this redesign test.

## Screenshots

These screenshots use synthetic fixture content and are for layout review, not real library data.

**Desktop populated Home — dark theme, 1440px**

![Desktop populated Home in dark theme](stage-7-stage-3-screenshots/home-desktop-dark.png)

**Mobile populated Home — dark theme**

![Mobile populated Home in dark theme](stage-7-stage-3-screenshots/home-mobile-dark.png)

**Mobile empty Home — light theme**

![Mobile empty Home in light theme](stage-7-stage-3-screenshots/home-empty-mobile-light.png)

## Limitations

- Viewport checks used desktop Edge emulation, not physical phones or tablets; Android Brave installation, standalone behavior, and mobile touch behavior were not tested.
- Real YouTube playback and end-to-end playback error cases were not verified with these synthetic video IDs.
- Player/navigation continuity was checked at the DOM lifecycle level only; no claim is made about uninterrupted playback.
- No Stage 4 work was started.
