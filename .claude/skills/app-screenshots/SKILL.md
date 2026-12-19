---
name: app-screenshots
description: Drive the locally installed Google Chrome over the DevTools protocol to check MyPreflight UI changes in the real app and to capture screenshots, animation frames and before/after comparisons, then turn them into 1920×1080 update graphics and the post for the Discord releases channel, and changelog entries for the website. Use this whenever a change needs to be seen in the browser ("check it in Chrome", "does it look right", "test on mobile", "the map jumps", "screenshot this"), whenever the Claude in Chrome tools are not connected, and whenever the user asks for graphics, slides, images or a before/after comparison to show the community, even if they do not say "screenshot".
---

# App screenshots and update graphics

This is how to see the MyPreflight web app the way a user does: a real Chrome, signed in, at a known time of day, with screenshots good enough to publish. Every step here exists because skipping it produced a wrong or misleading picture at least once, so read the "Things that bite" section before the first capture of a session.

The bundled files:

| File | What it is for |
|---|---|
| `scripts/cdp.mjs` | The driver. Talks to Chrome's DevTools port; runs a sequence of commands in **one** process |
| `scripts/start-chrome.sh` | Starts Chrome with its own profile and a debugging port |
| `scripts/start-main-server.sh` | Serves `origin/main` (the "before" version) from a git worktree on port 5174 |
| `scripts/probe-map-motion.js` | Records the Leaflet map's centre and zoom over seven seconds, to prove or disprove a map "jump" |
| `assets/slides.html` | The Discord slide template; data comes from a `slides.js` next to it |
| `assets/worlds.js` | Draws each slide's background from the seeded data behind the update: sky, airport, wind, text, profile, globe |
| `assets/slides.example.js` | A complete four-slide example (the tracking views update) to copy from |

Paths below are relative to the repo root; `$K` means `.claude/skills/app-screenshots` and `$S` the session scratchpad.

## 1. Start a Chrome you can drive

Prefer the Claude in Chrome extension tools when they are connected. When they are not (ToolSearch finds no `mcp__claude-in-chrome__*` tools), do not try to install anything: start the user's installed Chrome with a separate profile instead.

```bash
bash $K/scripts/start-chrome.sh 9333 $S/chrome-profile http://localhost:5173/sign-in
```

A separate `--user-data-dir` is what makes this safe: it is a second Chrome instance next to the user's own, with no access to their tabs or sign-ins, and it opens a visible window they can watch.

## 2. Sign in with the seed accounts

The API README (`~/Projects/ft/flight-tracker-api/README.md`) lists the seeded users; they share one password. Pick the role the page needs: `cabin-crew@example.com` for `/track`, `/rotations` and the other pilot pages, `operations@example.com` for operations pages, `admin@example.com` for the review queue. These are local seed accounts for the local API, so using them needs no confirmation.

```bash
CDP_PORT=9333 node $K/scripts/cdp.mjs signin cabin-crew@example.com 'P@$$w0rd'
```

`signin` waits for the form, fills it the way React expects (native value setter plus an `input` event; assigning `.value` alone leaves the form state empty) and waits for the access token in `localStorage`.

## 3. Drive it with `cdp.mjs`

Commands are chained with `--` and run in order **inside one process**:

```bash
CDP_PORT=9333 CDP_CLOCK=2026-01-01T13:51:00Z node $K/scripts/cdp.mjs \
  front -- viewport 1440 900 -- theme dark -- \
  nav /track/2d1c92f6-8ed1-4921-9a70-f71b1ed2e72d/tracking 9000 -- \
  shot $S/shots/after-tracking-dark.png -- \
  frames Briefing 7 160 $S/shots/to-briefing 0.2
```

| Command | Does |
|---|---|
| `front` | Brings the window forward and prints `document.visibilityState` |
| `viewport W H [mobile]` / `viewport reset` | Device metrics override; `mobile` gives a phone with DPR 2 |
| `nav URL [settleMs]` | Full navigation; a path starting with `/` is resolved against `CDP_ORIGIN` |
| `go PATH [settleMs]` | Client-side navigation through a real link click (no reload) |
| `signin EMAIL PASSWORD` | See above |
| `theme light\|dark\|auto` | Sets Flowbite's `flowbite-theme-mode`; applies on the next `nav` |
| `shot FILE` | Full-viewport PNG at `CDP_SCALE` (default 2) |
| `hover SELECTOR [click] FILE` | Real mouse move (and click), waits for tooltips, full-viewport PNG |
| `frames LABEL COUNT INTERVAL PREFIX [rate]` | Clicks the Briefing/Tracking switch and captures a frame sequence; `rate` slows CSS animations and view transitions |
| `eval EXPR` / `evalfile FILE` | Evaluates in the page and prints the JSON result |
| `sleep MS` | Waits |

| Variable | Effect |
|---|---|
| `CDP_PORT` | Which Chrome (9333 for the branch, 9334 for main) |
| `CDP_ORIGIN` | Which tab to attach to and how to resolve `/paths` (default `http://localhost:5173`) |
| `CDP_CLOCK` | ISO time the page's `Date` starts at on every document load |
| `CDP_SCALE` | Screenshot scale; 2 for material you will crop, 1 for final slides |
| `CDP_MOTION` | `reduce` to emulate reduced motion |
| `CDP_TOUCH` | Any value turns on touch emulation, so `(pointer: coarse)` matches |
| `CDP_API_DELAY` | Delay API and ADS-B responses, e.g. `/route=1800,/path=1200,400` |
| `CDP_TIMEOUT_MS` | Hard stop for the whole process (default 180000) |

## 4. Things that bite

Each of these cost a wrong screenshot or a hung run before it was understood.

- **Every override lives only as long as the process.** The clock script, reduced-motion, touch and focus emulation are attached to the DevTools session and vanish when `cdp.mjs` exits. If the page reloads afterwards (Vite does this on its own), the next screenshot shows the real date and the real media settings. Put a whole capture sequence — `nav` through the last `shot` — in one command.
- **A hidden window stops animations.** Chrome pauses `requestAnimationFrame` for a window covered by other windows, so a Leaflet `flyTo` freezes after its first frame and the map looks wrongly placed. Run `front` first and check it prints `visible`, or use `CDP_MOTION=reduce` when the animation itself is not what you are capturing.
- **Seeded flights are in the past.** Without a clock shift the tracking page reads "ARRIVAL OVERDUE 15919:51:09". Read the flight's timesheet (`GET /api/v1/flight/:id`) and set `CDP_CLOCK` to a moment in the phase you want to show. AA4912 (`2d1c92f6-8ed1-4921-9a70-f71b1ed2e72d`) is in cruise with mock ADS-B data generated from its nav log; `2026-01-01T13:51:00Z` is its last reported position, 26 minutes after takeoff at FL330. Graphics then carry the footer "Seeded demo flights, shown on the day they fly. Times in UTC."
- **The theme is not a media query.** The app's dark mode is Flowbite's `flowbite-theme-mode` in `localStorage`; emulating `prefers-color-scheme` changes nothing. Use `theme`.
- **Vite reloads a fresh page by itself.** On the first visit after a server start it re-optimises dependencies and reloads ("optimized dependencies changed. reloading" in the server log). A script waiting on a promise in the old document never returns; `cdp.mjs` exits after `CDP_TIMEOUT_MS` instead of hanging. Load the page once and let it settle before a capture run.
- **High-DPI comes from the screenshot, not the viewport.** A `deviceScaleFactor` override did not survive between runs; `shot` renders a clip at `CDP_SCALE` instead, which always works.
- **Copy buttons need focus.** `navigator.clipboard.writeText` fails in an unfocused page, so "copied" states never appear. `cdp.mjs` turns on focus emulation for this.
- **Touch layouts need touch emulation.** `viewport ... mobile` alone keeps a fine pointer, so the app's 44px `pointer-coarse:` targets do not apply. Add `CDP_TOUCH=1` when checking tap targets.
- **Leaflet jumps are invisible to DOM sampling.** An instant `setView` resets the map pane's transform to zero, so watching `.leaflet-map-pane` sees nothing. Use `evalfile $K/scripts/probe-map-motion.js` right after a `nav` with a short settle time; it reads the map instance and prints every change of centre or zoom.
- **Slow networks: delay the API, not everything.** Throttling the whole connection stalls Vite's module graph for minutes. `CDP_API_DELAY` holds back only `http://localhost/api/*` and the ADS-B mock, which reproduces data arriving in stages.
- **Slow motion only slows CSS.** `frames ... 0.2` stretches CSS transitions and view transitions; JavaScript animation such as Leaflet's fly does not slow down.

## 5. Capturing "before" from `main`

The API only accepts the origin `http://localhost:5173` (`flight-tracker-api/src/core/http/cors/cors.config.ts`), and the user's dev server already owns that port. Do not stash or swap their working tree. Serve `main` from a worktree on 5174 and look at it from a second Chrome that ignores CORS:

```bash
bash $K/scripts/start-main-server.sh $S/before origin/main 5174
bash $K/scripts/start-chrome.sh 9334 $S/chrome-before http://localhost:5174/sign-in --insecure
CDP_PORT=9334 CDP_ORIGIN=http://localhost:5174 node $K/scripts/cdp.mjs signin cabin-crew@example.com 'P@$$w0rd'
```

`start-main-server.sh` copies `node_modules` with `cp -c` (an APFS clone: instant and nearly free). A symlink does not work: Vite refuses to serve files outside the worktree and the page stays blank. `--disable-web-security` belongs only to this throwaway profile.

The old version has different labels (`Monitor`, not `Tracking`) and controls (buttons, not links); `frames` matches either.

## 6. Discord update graphics

A set is a Discord post: the slides and the text that goes with them. It lives in the landing repo (`~/Projects/ft/landing`), in a new folder `discord/YYYY-MM-DD-<slug>/` holding `post.md` and the numbered slides (`01-…png`), and it goes in the landing PR that carries the changelog entry it announces. The landing `AGENTS.md`, section "Discord announcements", is the source of truth for the format. **Merging that PR posts it** to the releases channel through a webhook, so the PR is the last look before the community sees it.

Sets made before the post moved there live on the Desktop (`mypreflight-briefing-update`, `mypreflight-dashboard-update`, `mypreflight-flight-tracking-update`, `mypreflight-tracking-views-update`); newer ones are in the landing repo's `discord/`. Look at the newest before starting so the new set matches.

1. Capture at `CDP_SCALE=2` and 1440×900, both versions, with the same clock and theme. Alternate themes across slides as earlier sets do, and capture each theme you will use.
2. Make a work folder with `assets/slides.html`, `assets/worlds.js`, a `slides.js` (start from `assets/slides.example.js`), a `data.js` (step 4), `app/assets/logo.svg` copied as `logo.svg`, and the captures in `shots/`.
3. Write one slide per change. The voice is the product's: terse, exact, plain. A headline of at most about 50 characters with one `<em>` accent; a two- or three-sentence lede; one sentence each for Before and After that a pilot would recognise from using the app. Panels crop the full screenshots in CSS: `crop(file, { x, y, w, h }, width)` in 1440×900 page coordinates (`CONTENT` drops the sidebar, `TOP_OF_PAGE` keeps the header and phase card), and `browser(url, file, region, width)` adds an address bar.
4. Draw each slide's world: the background, drawn from what the update delivered. A slide never stands on the flat page colour. Its `world` returns layers from `worlds.js`, bottom first, and the template lays them under everything:

   | Layer | Draws | Fed by |
   |---|---|---|
   | `worlds.sky({ timezone, at })` | The app's sky band over the whole slide, in the phase the app shows at that airport at that time (or `phase`: `dawn`, `day`, `dusk`, `night`) | The airport's `timezone`, the slide's clock |
   | `worlds.airport({ airport, runways, arrival, departure })` | The airport's outline and every runway, the arrival runways in the accent and the departure runways in ink, labelled, over a grid in degrees and minutes | `GET airport/:id`, `GET airport/:id/runway`, an ATIS report's `arrivalRunways` and `departureRunways` |
   | `worlds.wind({ metar })` | Streaks running with the wind | A METAR's `content` |
   | `worlds.text({ text, mark })` | The text a feature reads, as a strip along the top edge, the phrases in `mark` in the accent | An ATIS or NOTAM `content` |
   | `worlds.profile({ route, value, floor, format, ticks })` | A value along the planned route, across the slide by elapsed time: fuel on board, altitude | `GET flight/:id/route` |
   | `worlds.globe({ routes, airports, night })` | Routes over the land, the airports at their ends, the night side at the slide's clock | `{ fixes }` from `GET flight/:id/route`, or the flights of `GET user/me/flight-history` (signed in), whose `path` is null below two reports and then draws nothing; the airports |

   Pick what shows the feature working: an airport feature gets its airport with the runways in use, a flight plan its route or its fuel, a place its sky at the hour of the shot. A feature with none of these, such as a settings page, a dialog or the Transponder console, takes the flight or the airport its captures show: that flight's route or profile, or its departure airport. Like the screenshots, a world shows only seeded data: no invented routes, landmarks or figures. The worlds read `window.DATA` from `data.js`, written from the local API, which answers these reads without a sign-in:

   ```bash
   api() { curl -sf "http://localhost/api/v1/$1"; }
   airport() { api airport | jq -r --arg icao "$1" '.[] | select(.icaoCode == $icao).id'; }
   KBOS=$(airport KBOS) KPHL=$(airport KPHL)
   cat > data.js <<EOF
   window.DATA = {
     kbos: $(api airport/$KBOS),
     kbosRunways: $(api airport/$KBOS/runway),
     kbosWeather: $(api "airport/$KBOS/weather?source=say_intentions"),
     kphl: $(api airport/$KPHL),
     aa4912: $(api flight/2d1c92f6-8ed1-4921-9a70-f71b1ed2e72d/route),
   };
   EOF
   ```

   `GET user/me/flight-history` is the one read that needs a sign-in, as the pilot the shots show: take the `accessToken` from `POST auth/sign-in` and send it as `authorization: Bearer …`. The weather endpoint answers one `source` at a time (`aviation_weather_gov`, `say_intentions`, `faa_datis`, `vatsim`, `atis_guru`) and answers `aviation_weather_gov` without one, which carries no ATIS; take the source the shots show. A layer of class `detail` fades to a quarter under the headline and the copy column, so the words read first; the world shows around the panels. Place its subject where they leave room with `airport`'s `box` and `zoom`, or `globe`'s `center`, `at` and `scale`. `globe` loads d3-geo and the Natural Earth land from jsDelivr, so it needs the network, as the fonts do. The slides post as PNG, so a world is drawn still.

5. Render each slide at 1920×1080 and scale 1. The page sets its title to `ready` once the world is drawn, or to `world failed: …`:

   ```bash
   CDP_PORT=9333 CDP_ORIGIN=file:// CDP_SCALE=1 node $K/scripts/cdp.mjs viewport 1920 1080 -- \
     nav "file://$PWD/slides.html?slide=01-full-page-map" 4000 -- eval document.title -- \
     shot render/01-full-page-map.png -- viewport reset
   ```

6. Look at every render before copying it into the landing folder: no text running into a margin, pills not overlapping their text, crops showing whole controls, the clock reading the flight's day, the world's subject in the open rather than behind a panel, and no world label under the footer or on a panel's edge. Look once more at about 550 px wide, the size Discord shows a slide in the channel.
7. Write `post.md` next to the slides. Frontmatter: `changelog` (`app` or `transponder`) and the `version` of the changelog entry it announces. Body, in Discord markdown: a short bold heading saying what pilots get, without the version, such as `**Vertical profile is now live, clickable and zoomable!**`, one or two sentences on the change, then one bullet per slide or part of the feature with its name in bold, written the way the slide lines are. Leave out the closing line; the script appends "Changes were introduced in [v<version>](<changelog link>), see it in action on [MyPreflight](https://app.mypreflight.io)!". Run `npm run discord:check` in the landing repo: it prints the exact message, and fails on more than 2,000 characters, more than ten images, an em dash, or a heading that isn't bold or names a version.
8. Add the changelog entry. The website's changelog takes the raw captures, not the rendered slides: crop each before and after pair to the same component region, keep both themes, and encode them to AVIF. The slide's headline, lede and Before and After lines become the entry's title, summary and captions, without the `<em>` accent or a final full stop on the title. The `changelog-entry` skill covers the rest, from pinning the version to opening the PR to `mypreflight/landing`.

## 7. Clean up

Stop what this skill started and nothing else: `pkill -f "react-router dev --port 5174"`, `pkill -f "user-data-dir=$S/chrome-before"`, then `git worktree remove --force $S/before`. Leave the branch Chrome (9333) open if the user may want to click around, and say that it is open.
