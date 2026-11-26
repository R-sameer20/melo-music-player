# MELO

MELO is a mobile-first personal music library and playlist manager. It saves YouTube video references and metadata in browser storage, then plays videos through YouTube's official IFrame Player API. The local library works without an account or API key. Internet search uses a server-side YouTube Data API endpoint and requires a YouTube API key when deployed.

## Run locally

```sh
npm install
npm run dev
```

Vite prints the local URL. Production output is generated in `dist`:

```sh
npm run build
npm run preview
npm test
```

## Deploy

Build with `npm run build`, then publish the contents of `dist` to a static host for local-library features. Internet search requires the included server function, so deploy to Vercel and configure `YOUTUBE_API_KEY` as a server-side environment variable. Static-only hosting (including GitHub Pages and Netlify without a compatible function deployment) will not provide internet search. The app must be served over HTTPS for installation and service-worker features (localhost is also supported for development).

### Configure YouTube internet search

1. In Google Cloud Console, enable **YouTube Data API v3** and create an API key.
2. Restrict the key to **YouTube Data API v3**. Do not configure it as an HTTP-referrer/browser key: requests are made server-to-server. Do not put the key in a `VITE_` variable, source file, or browser storage.
3. For local development on Windows PowerShell:

   ```powershell
   Copy-Item .env.example .env.local
   notepad .env.local
   npm run dev
   ```

   Set `YOUTUBE_API_KEY` in `.env.local` and restart Vite after changing it. The file is ignored by Git. Vite's local middleware uses the key without exposing it in the browser bundle.
4. For Vercel, add `YOUTUBE_API_KEY` under the project's **Settings → Environment Variables**, then redeploy. The function is `api/youtube-search.ts`; it reads only `process.env.YOUTUBE_API_KEY`.
5. In Google Cloud, review quota usage and set quota alerts/limits where available. `search.list` typically costs 100 quota units per request; the default 10,000 daily units can therefore support about 100 uncached searches. MELO applies short-lived caching and a best-effort per-function-instance rate limit, not a global quota guarantee.

The API key previously pasted into the project conversation should be considered exposed: revoke/rotate it in Google Cloud and configure only the replacement in `.env.local` or Vercel. Never commit the replacement.

Local search does not need a separate backend process or port: `npm run dev` starts Vite, which serves both the frontend and `/api/youtube-search`. Set the key in `.env.local` and restart Vite after changing it. The API endpoint can be checked directly at `http://localhost:5173/api/youtube-search?q=Saiyaara`; without a configured key it returns an explicit 503 configuration error. There is no Vite proxy or hardcoded frontend API host.

For a GitHub Pages project site, set the repository path as the Vite base before building. For a repository named `melo-music-player`:

```sh
# macOS/Linux
VITE_BASE_PATH=/melo-music-player/ npm run build

# Windows PowerShell
$env:VITE_BASE_PATH = "/melo-music-player/"; npm run build
```

Publish `dist` using GitHub Pages. Use the actual project path in `VITE_BASE_PATH`; user/organization sites at the domain root can use the default `/`.

## Install on Brave for Android

Open the deployed HTTPS address in Brave, open the browser menu (⋮), then choose **Install app** or **Add to Home screen**. The exact menu label depends on the Brave version and whether the site meets installability requirements.

## Features

- Add YouTube links in `youtube.com/watch`, `youtu.be`, `music.youtube.com`, `/shorts`, `/embed`, and `/live` formats. IDs are validated and duplicate videos are rejected.
- Fetch best-effort title/channel metadata through YouTube oEmbed; edit it or enter it manually when metadata is unavailable.
- Organize songs into playlists, reorder playlist songs, and manage Favorites and Listen Later without duplicating song records.
- Search saved song titles, artists, and playlists; use playback queue controls for next, previous, shuffle, and repeat.
- Search YouTube through the server-side YouTube Data API endpoint. Results can be played in the persistent player or saved to the local library, Favorites, Listen Later, and playlists.
- Add existing library songs or YouTube search results to playlists in a multi-add dialog. Playlist membership is duplicate-safe, and YouTube results are saved in the shared library before being added.
- Choose Light, Dark, or System appearance. The preference is saved separately from library data and applied before the first render.
- Keep the player available while navigating; minimizing replaces the full-width dock with a draggable floating player. In video mode, its visible YouTube viewport remains at least 200×200. Hiding video or tucking the player pauses playback before the iframe is hidden; restore video before resuming. The same iframe remains mounted. YouTube's [required minimum functionality](https://developers.google.com/youtube/terms/required-minimum-functionality) prohibits obscuring embedded players and requires a minimum 200×200 viewport.
- Reposition the floating player by dragging its handle, using keyboard arrow keys, or choosing Reset position. Its location is saved locally and clamped on resize; a screen-edge retrieval control restores a tucked player.
- Persist library, queue, and paused current-track state locally; export and validate JSON backups, restore with confirmation, or reset with confirmation.
- Edit song title, artist, and HTTPS artwork; delete songs with cleanup from playlists, collections, history, and queue. Starter playlists can be filled but not renamed or deleted.
- Preserve malformed or unsupported saved data instead of overwriting it on startup. Import a valid backup or confirm a reset in Settings to resume saving.
- Use the official YouTube player, Media Session metadata/actions, optional Screen Wake Lock, responsive navigation, and installable PWA shell.
- Browse saved metadata while offline. The service worker caches the app shell and same-origin build assets only; it never caches YouTube media.

## Project structure

```text
public/
  icons/                  MELO app icons
  manifest.webmanifest    PWA metadata
  service-worker.js       App-shell and static asset cache
src/
  components/             App navigation, player, song list, playlist cards, empty states
  context/                Shared persisted library state
  hooks/                  Media Session and Wake Lock integrations
  pages/                  Home and Settings screens
  services/
    storage.ts            Versioned, validated local persistence
    youtubeUrl.ts         YouTube URL parsing
    youtubeMetadata.ts    oEmbed metadata lookup
    youtubeSearch.ts      Same-origin search client, caching, response validation
    queue.ts              Queue advancement
    playlists.ts          Playlist creation and ordering
    pwa.ts                Service-worker registration
  utils/
    id.ts                 Stable unique IDs
  App.tsx                 Section navigation, library flows, and playback state
  App.css                 Responsive application styles
  index.css               Global styles and Tailwind entry
  main.tsx                React bootstrap, error boundary, service-worker setup
  types.ts                Library and playlist models
server/
  youtubeSearch.ts        Server-only YouTube Data API handler and quota-conscious cache
api/
  youtube-search.ts       Vercel serverless function wrapper
index.html                Mobile/PWA metadata
vite.config.ts            Vite, React, Tailwind, local API middleware, and deploy base path
```

`src/components/AppNavigation.tsx` provides the responsive desktop sidebar and mobile bottom navigation. See [`docs/STAGE_7_STAGE_2_REPORT.md`](docs/STAGE_7_STAGE_2_REPORT.md) for its implementation and verification details.

## YouTube and browser limitations

- Playback uses only YouTube's official embedded player. Videos can be unavailable, blocked from embedding, or interrupted by ads. MELO does not remove or bypass ads.
- YouTube search requires a configured server endpoint and API key. Google API quota, video availability, embedding restrictions, network access, and advertisements remain controlled by Google/YouTube. The server's in-memory cache and rate limiter are best-effort per runtime instance.
- YouTube oEmbed is best effort; private, deleted, or otherwise unavailable videos may not provide metadata or play.
- Autoplay, lock-screen controls, Media Session, volume controls, screen wake lock, installation, and background audio depend on the browser, operating system, permissions, and YouTube player behavior. Wake Lock does not guarantee background audio.
- Offline mode is for the saved library metadata and app shell; YouTube playback and remote thumbnails require a network connection.
- Library data is stored in this browser on this device. Clearing site data removes it; use JSON export for backups.

## Verification

`npm test` runs the Vitest suite. `npm run build` runs TypeScript project checks and a production build; `npm run lint` runs Oxlint. See [`docs/STAGE_2_TEST_REPORT.md`](docs/STAGE_2_TEST_REPORT.md) for automated reliability coverage, [`docs/STAGE_3_TEST_REPORT.md`](docs/STAGE_3_TEST_REPORT.md) for prior browser results, [`docs/STAGE_4_IMPLEMENTATION_REPORT.md`](docs/STAGE_4_IMPLEMENTATION_REPORT.md) for Stage 4 details, [`docs/STAGE_5_IMPLEMENTATION_REPORT.md`](docs/STAGE_5_IMPLEMENTATION_REPORT.md) for Stage 5, [`docs/STAGE_7_STAGE_1_REPORT.md`](docs/STAGE_7_STAGE_1_REPORT.md) for the design-system changes, and [`docs/STAGE_7_STAGE_2_REPORT.md`](docs/STAGE_7_STAGE_2_REPORT.md) for the responsive navigation shell. Real video playback, Android PWA installation, and background playback must be checked in the target browser/device; these implementation reports do not claim those tests.
