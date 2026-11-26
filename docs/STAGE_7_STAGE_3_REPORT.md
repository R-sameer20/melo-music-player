# MELO Stage 7 — Stage 3 Home Redesign Report

## Summary

Home has been pared back to a compact “Your music” header, a four-song Recently played preview, and a small Your playlists section. The previously added Recently added section and Quick Access cards were removed; Favorites and Listen Later remain accessible through existing navigation. No library schema, navigation, or player lifecycle changes were made for this refinement.

## Files changed or added

- `src/pages/HomePage.tsx` — composes the compact header, recent-played preview, and playlist preview.
- `src/components/home/HomeQuickAccess.tsx` — removed; its destinations are already available through navigation.
- `src/components/home/HomeSongCard.tsx` — artwork-led song tile with lazy artwork, fallback, and the existing play callback.
- `src/components/PlaylistGrid.tsx` — reused playlist cards with optional create-card and open-indicator behavior; defaults for other pages are preserved.
- `src/App.tsx` — supplies the existing playback, playlist navigation, and creation callbacks.
- `src/App.css` — minimal Home layout and responsive styles; also retains the long-playlist-label overflow fix from the prior review.
- `src/pages/HomePage.test.tsx` — verifies compact content, preview limits, empty states, and missing-art fallback.
- `docs/stage-7-stage-3-screenshots/` — representative screenshots embedded below.
- `docs/STAGE_7_STAGE_3_REPORT.md` — this report.

## Sections and data

- **Header:** “Your music,” without a hero, description, or extra action.
- **Recently played:** resolves existing `recentlyPlayed` IDs to library songs, preserves playback-history ordering, and displays up to four. Selecting a card uses the existing playback callback and queue context. There is no “See all” link because no dedicated history destination exists.
- **Your playlists:** displays up to four existing playlists in stored order using `PlaylistGrid` collages. Cards open the selected playlist. “See all” opens the existing Playlists destination; if there are no playlists, a compact prompt invokes the existing create flow.

No separate Recently added, All Songs, Favorites, Listen Later, Search, recommendation, or statistics sections are present. Empty playback history has a single unobtrusive message. No recommendations or history are fabricated.

## Visual, responsive, and accessibility details

The Home content is constrained to 930px and uses the existing Stage 1 theme tokens. Artwork leads the recent-played section; song and artist labels truncate cleanly. The artwork grid uses four columns on desktop and three on tablet, then becomes a compact thumbnail list on mobile. Playlist cards adapt to four columns on desktop and two on tablet/mobile. The existing sidebar and mobile bottom navigation are unchanged.

Artwork uses existing thumbnail URLs, fixed dimensions/aspect ratios, lazy loading, async decoding, and a local fallback for unavailable images. Playlist collage thumbnails are lazy-loaded and hidden on error. Semantic headings, named buttons, descriptive artwork alt text, keyboard focus styles, and existing reduced-motion behavior are retained. The page reads local library data without additional requests or dependencies.

## Verification

**Automated checks**

- `npm test` — 62 tests passed across 13 files.
- `npm run lint` — passed.
- `npm run build` — TypeScript checks and production build passed.
- `git diff --check` — passed.

**Manual checks**

Performed in an isolated Microsoft Edge 158.0.4370.33 profile on Windows using responsive viewport emulation at **360, 375, 390, 430, 768, 1024, and 1440 CSS pixels**. Synthetic fixture data was used; the real library was not changed. Checked empty, single-song, and populated states; the four-item recent-played cap; existing playlist cards and empty create prompt; the prompt opening the existing creation modal; long titles and playlist names; light and dark themes; and no page-level horizontal overflow. The Playlists “See all” action opened the existing playlist overview. Search, Library, and collection navigation were checked in the prior Stage 3 validation.

A Home song selection created the existing player and one YouTube iframe. The same player and iframe DOM instances remained mounted while navigating to Your Library and back to Home. The synthetic video displayed the YouTube placeholder/buffering state, so successful real-video playback, queue advancement, restricted/unavailable video behavior, and network recovery were **not** established by this redesign test.

## Screenshots

Screenshots use synthetic fixture content for visual review only.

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
