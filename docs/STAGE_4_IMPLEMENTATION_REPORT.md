# MELO Stage 4 implementation and bug-fix report

## Root cause and configuration findings

The Search page sent requests to the same-origin `/api/youtube-search` route. Local development serves that route as Vite middleware; production uses the Vercel function in `api/youtube-search.ts`. There is no separate backend process or second development port, and `vite.config.ts` does not use a proxy.

The server reads `YOUTUBE_API_KEY` from its environment. Inspection found:

- No `.env`, `.env.local`, `.env.development`, or `.env.development.local` file.
- `.env.example` contains `YOUTUBE_API_KEY=` with no value.
- Neither `YOUTUBE_API_KEY` nor `VITE_YOUTUBE_API_KEY` is set in the running process.
- The only active development listener is Vite on port 5173; no separate backend listener is running.
- A direct request to `http://localhost:5173/api/youtube-search?q=Saiyaara` returned HTTP 503 with code `not_configured`. This confirms the reported message is caused by the absent server configuration, not a search query or result-rendering bug.

There was also a local-origin mismatch in the shared browser preview: it was open at `127.0.0.1:5173`, while the running Vite process listened on `::1` (`localhost`). Requests from that stale preview failed to connect. Opening the preview at `http://localhost:5173` reached the route and reproduced the explicit 503 configuration response.

The Google Cloud project and YouTube Data API v3 enablement could not be inspected: there is no configured server key or project access in this environment. The API key pasted into the conversation is considered exposed; it was not read from the environment, used, or copied into project files. Revoke/rotate it before configuring a replacement.

The Vite process was already running outside this session, so its earlier startup logs were unavailable. The endpoint was tested directly instead.

## Changes

- The search client now distinguishes offline browser state, an unreachable `/api/youtube-search` route, an unconfigured server key, an invalid/restricted key, a disabled YouTube Data API, quota limits, upstream failures, and empty results.
- The shared server handler maps invalid-key, API-disabled, and quota errors to distinct safe response codes without forwarding Google error details or credentials. Query fields remain `part=snippet`, `type=video`, `maxResults=10`, `videoEmbeddable=true`, and `videoSyndicated=true`.
- Development setup uses one process: set `YOUTUBE_API_KEY` in `.env.local`, restart Vite, then run `npm run dev`. No backend port, CORS rule, proxy, or `VITE_YOUTUBE_API_KEY` is needed.
- The player now has explicit `expanded`/`minimized` display states. Minimizing removes the full-width dock and its reserved page padding; a floating thumbnail restore control and the same mounted YouTube iframe remain. The state change does not call pause, destroy, reload, or seek on the player.

**YouTube visibility limitation:** The requested mode that visually hides the entire iframe while continuing playback was not implemented. YouTube's [required minimum functionality](https://developers.google.com/youtube/terms/required-minimum-functionality) requires a player viewport of at least 200×200 and prohibits obscuring any part of an embedded player. The minimized state therefore retains a visible 200×200 floating video area plus a separate restore button. The full-width bottom bar and its controls are hidden, and the page does not reserve the expanded dock's space.

## Exact files modified for this fix

- `README.md`
- `docs/STAGE_4_IMPLEMENTATION_REPORT.md`
- `src/App.tsx`
- `src/App.css`
- `src/components/PersistentPlayer.tsx`
- `src/components/PersistentPlayer.test.tsx`
- `src/services/youtubeSearch.ts`
- `src/services/youtubeSearch.test.ts`
- `server/youtubeSearch.ts`
- `server/youtubeSearch.test.ts`
- `vite.config.ts`

## Validation performed

- `npm test` — 9 test files, 42 tests passed.
- `npm run build` — TypeScript checks and production build passed.
- `npm run lint` — Oxlint passed.
- Vite started on port 5173. The app returned HTTP 200, and the API route was tested directly and through the Search page at `http://localhost:5173`; both reported the expected missing-key response.
- The Search UI showed the specific server-configuration message rather than an offline warning. Local API tests cover missing configuration, invalid key, disabled API, quota, timeout, malformed responses, and no results.
- Player tests verify both display states render exactly one YouTube frame and provide the restore affordance. Source inspection confirms the display-state change does not conditionally remove `YouTubeFrame`; actual video playback continuity was not measured.

## Not verified

- No real YouTube Data API request succeeded: the server key is not configured. The `Saiyaara` acceptance search, returned metadata/thumbnails, and actual search-result playback remain unverified. No successful results were faked.
- Whether YouTube Data API v3 is enabled in the user's Google Cloud project remains unverified.
- Minimize/restore during actual playback, preservation of playback position/status, queue advancement, Media Session behavior, and real video playback remain manual tests.
- The browser canvas did not expose a way to set 360px, 390px, or 430px viewports. Those widths, and Android Brave, remain untested.
- No production Vercel deployment or Android/background-playback test was performed.

## Required configuration and commands

For local development on Windows PowerShell:

```powershell
Copy-Item .env.example .env.local
notepad .env.local
npm run dev
```

Add a newly rotated key as `YOUTUBE_API_KEY=...` in `.env.local`; never add it to frontend code, browser storage, or a `VITE_` variable. Restart Vite after setting it. Test the endpoint directly at `http://localhost:5173/api/youtube-search?q=Saiyaara`.

For production, enable YouTube Data API v3, restrict the replacement key to that API, set `YOUTUBE_API_KEY` in Vercel **Settings → Environment Variables**, and redeploy. Vercel serves `api/youtube-search.ts`; no separate API server command is required. Monitor quota; `search.list` typically costs 100 units per uncached request.

## Manual regression checklist

- With a real existing song playing: minimize, confirm the full-width bar disappears, navigate to Search, and restore. Verify the same track and playback position continue. The visible floating iframe remains because YouTube requires it.
- Search `Saiyaara` with the configured server key; verify titles/thumbnails, play one result, save it once, add it to Favorites/Listen Later/playlists, and repeat minimize/restore.
- At 360px, 390px, and 430px, check for horizontal overflow, blank bottom padding, and overlap with navigation or content.
- Separately test restricted/unavailable videos, network interruption, offline mode, and YouTube quota errors.
