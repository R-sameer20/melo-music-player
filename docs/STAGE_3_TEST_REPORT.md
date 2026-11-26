# MELO Stage 3 Real-World Test Report

## Environment and scope

- **Browser:** Microsoft Edge 158.0.0.0, as reported by the browser canvas user agent.
- **Host:** Windows desktop browser canvas. This was not an Android device or Brave.
- **Production preview:** `http://127.0.0.1:4174/`. Localhost is treated as a secure context by this browser; this was not a public HTTPS deployment.
- **App runtime:** Node v24.14.0, npm 11.9.0, Vite production preview.
- **Screenshots:** A desktop production-preview capture was taken in the session browser while an embedded video reported `Playing`. The browser screenshot was not exported as a repository image.

## Automated checks

| Check | Expected | Actual | Result |
| --- | --- | --- | --- |
| Dependency availability | Existing dependencies are present; install only if missing | `node_modules` was present; no install was needed | Pass |
| `npm run dev` | App starts and serves the shell | Vite ready at `http://localhost:5173/`; HTTP 200 | Pass |
| `npm test` | Focused reliability tests pass | 6 files, 24 tests passed | Pass |
| `npm run build` | TypeScript project checks and production build pass | TypeScript checks passed; Vite built production assets | Pass |
| `npm run lint` | Oxlint reports no issues | Completed without warnings or errors | Pass |
| `npm run preview` | Production output is served | `http://127.0.0.1:4174/` and service-worker script returned HTTP 200 | Pass |

## Browser and integration checks performed

### YouTube

| Scenario | Actual result | Result |
| --- | --- | --- |
| Add a real public link: `https://www.youtube.com/watch?v=M7lc1UVf-VE` (“YouTube Developers Live: Embedded Web Player Customization”) | oEmbed returned the title and Google for Developers channel; the YouTube thumbnail loaded | Pass |
| Start playback through a user click | Official YouTube IFrame Player API moved from `Buffering` to `Playing` in both dev and production previews | Pass |
| Pause and resume | Player status changed to `Paused`, then returned to `Playing` | Pass |
| Switch tracks | Next moved from the embeddable video to the second queued video; previous returned to the first video | Pass |
| Reload with a saved current track | Library and current track remained present; player returned paused with a `Play` control, not autoplaying | Pass |
| Restricted embed: `https://www.youtube.com/watch?v=dQw4w9WgXcQ` | Metadata and thumbnail loaded, but YouTube returned player error 150. MELO now describes this as an embed declined by YouTube, possibly unavailable or owner-restricted; it does not auto-skip | Handled |
| Metadata-unavailable link: `https://www.youtube.com/watch?v=abcdefghijk` | oEmbed returned 404; MELO showed its manual title/artist fallback. The player later returned error 150 rather than a definitive unavailable-video code | Partial; unavailable playback classification not reproduced |
| Ads | Embedded playback was through YouTube’s official player only; no ad bypass or media caching was used | Compliant |

Natural end-of-video queue advancement was not observed; next/previous queue controls were exercised, and queue boundary behavior remains covered by unit tests.

### Responsive interface

The app was rendered in same-origin iframe viewports at the requested widths and at representative tablet/desktop widths. `scrollWidth` did not exceed the layout viewport at any tested size.

| Viewport width | Main layout | Player/video region | Horizontal overflow |
| ---: | --- | --- | --- |
| 360px | Mobile navigation; two-column playlist cards | 321 × 200px visible region | No |
| 390px | Mobile navigation; two-column playlist cards | 351 × 200px visible region | No |
| 430px | Mobile navigation; two-column playlist cards | 391 × 200px visible region | No |
| 768px | Collapsed desktop sidebar; four-column playlist cards | 200 × 200px | No |
| 1280px | Full sidebar and desktop layout | 242 × 200px | No |

At 360px, the mobile menu opened, Search rendered and navigation closed the menu, the Add Song modal stayed within the viewport, and Settings remained scrollable. The embedded YouTube region stayed at least 200 × 200px in measured layouts. These checks used desktop browser emulation via iframe sizing, not physical phones.

### PWA and offline indicators

- The production preview registered and activated `service-worker.js` at `/` in the localhost browser.
- The manifest declared `display: standalone`; both 192px and 512px SVG icons returned HTTP 200.
- The service-worker cache contained the app root, manifest, icons, and hashed CSS/JS assets. The service-worker code restricts cache additions to same-origin requests/assets.
- A synthetic `offline` browser event displayed MELO’s Offline badge, and a synthetic `online` event removed it.
- With the production preview server stopped, reloading the controlled localhost page succeeded from the service-worker app-shell cache and rendered a saved test library record from local storage.
- This was a controlled origin-server outage in desktop Edge, not a radio/network disconnect or an Android offline test.

## Fixes made during Stage 3

- Replaced numeric YouTube player error output with actionable messages that do not overstate why a video cannot be embedded.
- Surfaced player/API failures through the existing status and toast UI, including on narrow layouts where the player status line is hidden.

## Failed, blocked, and unverified checks

No automated test, build, or lint check failed. The following could not be verified in this environment:

| Check | Status |
| --- | --- |
| Public HTTPS deployment and Brave install prompt | Not performed; no deployment host or authorized deployment credentials were configured |
| Android Brave installation, home-screen launch, standalone mode, and app icon appearance | Not performed; no Android device available |
| Library persistence across Android app close/reopen | Not performed on a phone; desktop production-preview reload was verified |
| Offline library browsing on Android | Not performed; desktop localhost server-outage fallback was verified |
| Real network interruption during playback or metadata loading | Not performed |
| Screen locked | Not performed |
| App minimized | Not performed |
| Browser in background | Not performed |
| Device battery-saving mode | Not performed |
| Audible output on speakers/headphones | Not independently measured; the player API reported `Playing` |

## Controlled Android test instructions

1. Run `npm run build` and deploy the contents of `dist/` to a static host that serves HTTPS. MELO’s default Vite base path is `/`; use that unless deploying under a project subpath.
2. On the Android phone, open the deployed `https://` URL in Brave. Open the **⋮** menu and choose **Install app** or **Add to Home screen**.
3. Launch MELO from the home screen. Add a public, embeddable YouTube video and start it with a tap. Verify the app title/icon, standalone window, pause/resume, and next/previous controls.
4. Close MELO, reopen it from the home-screen icon, and confirm the library is still present and the saved track is paused until tapped.
5. After loading the app once, disable Wi-Fi/mobile data and reopen it to check saved library browsing. Re-enable the network before testing YouTube playback; video and remote artwork need connectivity.
6. Separately test playback with the screen locked, app minimized, browser backgrounded, and battery saver enabled. Record the phone model, Android version, Brave version, and result for each. Background audio is browser/OS/YouTube-dependent and is not guaranteed.
