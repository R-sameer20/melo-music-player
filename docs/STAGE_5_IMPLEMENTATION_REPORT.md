# MELO Stage 5 Implementation Report

## Summary

Stage 5 refines the existing MELO application rather than replacing its architecture. It adds a restrained light/dark/system theme, playlist descriptions and a duplicate-safe Add Song workflow, and a persistent draggable floating player. No package dependencies or backend services were added.

## Design and theme

- The light theme uses white (`#FFFFFF`), near-white surfaces (`#FAFAFC`, `#F5F5F8`), charcoal text (`#24242B`), and subtle borders (`#ECECF1`). Primary actions use charcoal rather than green.
- Low-opacity pink, blue, orange, and lavender radial washes sit behind the interface.
- The dark theme uses `#101116` for the page, `#171820` for secondary surfaces, `#1C1E28` for cards, `#F3F3F6` for primary text, and `#2A2C36` for borders. Pastel washes are dimmed.
- Settings offers Light, Dark, and System. The preference is stored under `melo.theme.v1`, outside the library schema; the initial HTML bootstrap applies it before the app renders. System mode tracks operating-system preference changes.
- Playlist emojis remain in stored records for compatibility, but the updated playlist UI uses restrained Lucide icons and does not render those decorative emoji fields.

## Playlists

- Playlists support an optional description without changing the existing library schema version.
- The playlist page exposes Play all, Shuffle, Add Song, and playlist settings. It shows the song count and an empty state; total duration remains unavailable because the current song model has no duration metadata.
- Add Song opens a multi-add modal with separate library and YouTube tabs. Existing songs are added directly; YouTube results are first saved to the shared library, then added to the playlist. Existing playlist membership is shown and duplicate additions are prevented.
- YouTube search uses the existing same-origin search service. It does not create a playlist-specific song store.

## Floating player and YouTube requirements

- Player presentation is a single `PlayerDisplayState`: `expanded`, `floating-video`, `floating-audio`, or `edge-hidden`. Playback state and saved position remain separate.
- The expanded bottom dock is replaced by a draggable floating widget. A dedicated pointer/touch handle moves it; keyboard arrow keys and Reset position are alternatives. Coordinates are saved under `melo.player-position.v1`, clamped to the viewport, and adjusted on resize. The screen-edge arrow retrieves a tucked player.
- The video mode keeps the YouTube viewport at 200×200 CSS pixels. The floating-player entry has no fade or scale animation, so it does not temporarily shrink or obscure the embedded player.
- Hiding the video or tucking the player requests a pause and keeps the video visible until YouTube reports the paused state. The iframe is then hidden but remains mounted. Playback controls in the compact audio mode restore the video before playback can resume; restoring the expanded player preserves the existing song, queue, and iframe.
- These decisions follow YouTube's [Required Minimum Functionality](https://developers.google.com/youtube/terms/required-minimum-functionality), including the 200×200 minimum viewport and visibility requirements. This does not claim that audio-only playback or uninterrupted background playback is supported.

## Files created

- `src/services/theme.ts`
- `src/services/theme.test.ts`
- `src/components/PlaylistAddSongModal.tsx`
- `src/services/floatingPosition.ts`
- `src/services/floatingPosition.test.ts`
- `docs/STAGE_5_IMPLEMENTATION_REPORT.md`

## Files modified

- `README.md`
- `index.html`
- `src/index.css`
- `src/App.css`
- `src/App.tsx`
- `src/types.ts`
- `src/pages/SettingsPage.tsx`
- `src/pages/HomePage.tsx`
- `src/components/PersistentPlayer.tsx`
- `src/components/PersistentPlayer.test.tsx`
- `src/components/PlaylistControls.tsx`
- `src/components/PlaylistGrid.tsx`
- `src/components/SongList.tsx`
- `src/services/storage.ts`
- `src/services/storage.test.ts`
- `src/services/playlists.ts`
- `src/services/playlists.test.ts`

## Verification performed

### Automated

- `npm test` — 56 tests passed across 11 files.
- `npm run build` — TypeScript project checks and Vite production build passed.
- `npm run lint` — Oxlint passed.

### Local browser

The local Vite application was opened at `http://localhost:5173` in Microsoft Edge 158 on Windows.

- Changed Appearance to Dark and verified the dark page background and saved preference. Reloaded and verified Dark persisted, then removed the temporary preference and reloaded to restore the initial System default.
- Opened the Gym playlist and verified its actions and empty state. Opened Add Song, checked both library and YouTube tabs, and ran a live YouTube search for “Miles Davis jazz”; results returned through the existing search service. No result was saved, so the library and playlist were not changed.
- Checked responsive application layout at 360, 390, 430, 768, 1024, 1280, and 1440 CSS-pixel viewport targets using same-origin browser frames; the document and body had no horizontal overflow. A layout fixture using the floating-player CSS measured a 200×200 video area at each target width, with no horizontal overflow.

## Not tested / remaining limitations

- No YouTube video was played. Playback continuity, restricted/unavailable video handling, network interruption, ads, and YouTube player state transitions were not manually exercised.
- No Android device or Brave PWA installation was available for this verification. Home-screen installation, standalone behavior, persistence after app closure, offline browsing, screen lock, background/minimized behavior, and battery-saving behavior remain unverified.
- Pointer/touch dragging was not manually exercised on a physical mouse or touch device. The layout and bounds logic have automated coverage, but rotation and real-device touch behavior still need device testing.
- The local library was empty during browser checks, so populated-library additions and duplicate prevention were validated by code/tests rather than by adding a real item in the browser.
- System-theme switching is implemented, but changing the operating-system theme was not manually tested in this browser session.
- The browser run was a local development preview, not an HTTPS deployment. Do not treat it as installability or PWA acceptance evidence.
- The report includes no device screenshots because no Android device or populated player session was tested.

For Android testing, deploy the production build to an HTTPS host, open that HTTPS URL in Brave, and use Brave's **Install app** or **Add to Home screen** menu item. Verify the library and playback separately; YouTube and the operating system may stop playback in the background.
