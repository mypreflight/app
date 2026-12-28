# AGENTS.md

This file provides guidance to coding agents working with code in this repository.

## MyPreflight knowledge base

This repo is part of MyPreflight. The knowledge base lives in the product repo, [mypreflight/product](https://github.com/mypreflight/product). It is the primary source of truth for product decisions, data sources and design rules; it holds no code or architecture, which this file covers. Read it by URL before working here:

- Start: https://raw.githubusercontent.com/mypreflight/product/main/CLAUDE.md
- Design rules: https://raw.githubusercontent.com/mypreflight/product/main/product/brand/design-rules.md

If this file or the code contradicts the knowledge base, the knowledge base takes precedence. Flag the conflict; don't silently change either side.

Anything shared between repos belongs in the knowledge base; this file keeps what is specific to this repo. When your change alters product behaviour, also open a PR to the knowledge base updating the matching file. When it ships something a pilot will notice, also open a PR to [mypreflight/landing](https://github.com/mypreflight/landing) adding a changelog entry with before and after screenshots. The `changelog-entry` skill in `.claude/skills/` writes it; the landing repo's `AGENTS.md`, under "Changelog", holds the schema.

## Project Overview

MyPreflight is a frontend SPA for scheduling and tracking flights in a flight simulator environment. It manages flights, aircraft, airports, crews, and passengers with role-based access (Operations, Admin, CabinCrew).

- **Frontend only** — backend API is a separate repo ([mypreflight/api](https://github.com/mypreflight/api))
- **Framework**: React Router v8 with SSR disabled (`react-router.config.ts: ssr: false`), React 19, Vite 8, TypeScript 7 (strict)
- **Styling**: Tailwind CSS v4 (configured via `@theme` directives in `app/styles/index.css`, no `tailwind.config.ts`), Flowbite React for UI components
- **Forms**: Formik + Yup — schemas live per feature (`app/features/<domain>/schema.ts`), shared field schemas in `app/shared/validator/`
- **Linting/Formatting**: Biome (2-space indent, 120-char line width, double quotes)
- **PWA**: `vite-plugin-pwa` with `registerType: "prompt"` — installable, prompts to reload on a new version. Launch assets (`public/icons/`, `public/splash/`) are generated, not hand-drawn — see "PWA launch assets" below
- **Node**: 26 (see `.nvmrc`)

## Commands

```bash
npm run dev          # Vite dev server with HMR (localhost:5173)
npm run build        # Production build (output: ./build/client)
npm run typecheck    # react-router typegen + tsc --build --noEmit
npm run lint         # Biome check (linter + formatter)
npm run lint:fix     # Biome auto-fix
npm run storybook    # Storybook dev server (localhost:6006)
npm run build-storybook  # Static Storybook in storybook-static/
npm run test:storybook   # Every story as a test in headless Chromium (Vitest)
```

There are no unit tests; Storybook stories run as tests (see "Storybook"), so every new component ships with its stories. CI runs lint, typecheck, the app build, the Storybook build and the story tests on PRs (`.github/workflows/integrity.yaml`).

## Architecture

### Path Alias

`~/*` maps to `./app/*` — use `import { useApi } from "~/shared/api/useApi"`.

### Feature Slices (`app/features/<domain>/`)

Code is sliced by domain, not by technical layer. There are ~20 slices (`flight`, `airport`, `aircraft`, `operator`, `rotation`, `delay`, `emergency`, `diversion`, `notam`, `runway`, `terminal`, `gate`, `parking-position`, `travel`, `user`, `auth`, `adsb`, `airframe`, `skylink`, `live-map`, `debrief`). A slice uses as many of these as it needs:

```
components/            feature-owned React components
hooks/                 feature-scoped hooks and context providers
model/                 the slice's domain, one kind per file and per folder
  <slice>.model.ts     enums, types, constants and API-shaped classes; no functions
  <concept>.model.ts   the types and constants of one concept
  calculation/         functions that derive values
  mapper/              conversions: formatters, parsers, failure messages, map layers, form <-> request
  policy/              rules: may this happen now?
infra/                 browser I/O other than the API: storage, redirects, script loading, static data
service.ts             API service class
schema.ts              Yup validation schemas
form.ts                Formik initial values / form types
request.ts             request payload types
i18n.ts                enum-to-human-label translators
index.ts               barrel export, only where another slice imports through it
```

A file under `model/` is named `<concept>.<kind>.ts` and keeps its private helpers; anything else goes to the folder for its kind. Inside a slice, import from the file that declares a symbol, never through the slice's own `index.ts`: a round trip through the barrel makes an import cycle, and a module that reads an enum while it loads (`new Set([FlightStatus.InCruise])`) then sees it undefined although typecheck and build pass.

**Policies** (`<slice>/model/policy/<concept>.policy.ts`) are `can…` predicates named after the API's asserts (`assertCanChangeArrivalRunway` becomes `canChangeArrivalRunway`). Components and routes ask a policy instead of comparing statuses themselves, and disable or hide the control when it answers no. Flight windows are `{ from, until }` over the lifecycle order in `app/features/flight/model/policy/lifecycle.policy.ts`, `until` being the first status that closes them. Each file keeps its rules in lifecycle order: by the status a rule opens at, then the one it closes at, then by name; rules that follow no status come last.

Cross-feature building blocks live in `app/shared/` (`api/`, `ui/`, `hooks/`, `lib/`, `models/`, `validator/`, `pwa/`). Logic that belongs to no domain and that more than one slice needs lives in `app/shared/lib/`: great-circle distance, bearing and offsets in `greatCircle.ts`, UTC calendar helpers in `date.ts`, and `MINUTE_MS`, `HOUR_MS` and `DAY_MS` in `time.ts`. Global app state lives in `app/app-state/`. The marketing site is a separate repo ([mypreflight/landing](https://github.com/mypreflight/landing)), so this repo has no landing page.

### API Service Layer (`app/shared/api/api.service.ts`)

Two base classes:
- `AbstractApiService` — unauthenticated requests
- `AbstractAuthorizedApiService` — extends it with bearer auth

Auth handling in the authorized base class:
- Tokens in localStorage via `app/shared/lib/tokenStorage.ts` — `at` (access), `rt` (refresh), `at_exp` (access token expiry in ms, decoded from the JWT)
- Refresh is **proactive** — `isAccessTokenExpired()` (30s skew) refreshes before the call — and **reactive**, retrying once after a 401
- `fetchWithAuthWithoutRetry` refreshes proactively, sends once and never replays a 401. Use it where the API answers 401 for a wrong password (`change-password`, `change-email`, `unlink-google-account`, `unlink-discord-account`): through `fetchWithAuth` a typo costs a token rotation and, with a dead refresh token, `refreshAccessToken` clears the tokens and redirects to `/sign-in`. It also accepts an empty body on any status (`change-email` answers 202 with none). Use it for any new endpoint that takes `currentPassword`, and map its 401 to the password field, never to sign-in
- `POST /api/v1/user/me/change-email` answers 202 even when it sends nothing: within five minutes of the last request it keeps the pending address and mails no link, whatever address was asked for. So `EmailSection` re-reads the profile and compares the pending address before and after, lower-cased because the API lower-cases it, and says a link was sent only when the pending address became the one submitted
- 4xx responses reject with `ErrorResponse<T>`, carrying `violations` for field-level form errors
- Account and sign-in failures are told apart by the API's message text, not by a code: each `*Failure.mapper.ts` in `auth` and `user` (`discordFailure`, `googleFailure`, `unlinkFailure`, `passwordChangeFailure`, `emailChangeFailure`) matches a lowercased substring of `message`, such as "joining the server was not authorized" or "this discord account is already linked to another user". Rewording one of those errors in mypreflight/api drops the app to its generic message and no build or test fails, so change both sides together

Each domain implements its own service in `app/features/<domain>/service.ts` (every slice except `notam`, whose NOTAMs are fetched through `AirportService.fetchNotams`). There are two entry points:

- **`useApi()`** (`app/shared/api/useApi.tsx`) — 28 authorized services, instantiated once in `ApiProvider` and mounted in `root.tsx`
- **`usePublicApi()`** (`app/shared/api/usePublicApi.tsx`) — the unauthenticated set used by the public map: `PublicFlightService`, `PublicRunwayService`, `PublicTerminalService`, `PublicParkingPositionService`, `PublicGateService`, `PublicLiveMapService` and `AdsbService`. Plain module-level singletons, no provider.

```typescript
const { flightService } = useApi();
const flight = await flightService.fetchFlightById(id);
```

### State Management

All state is React Context — no Redux/Zustand.

Global providers, mounted in `app/root.tsx`:
- **`useToast()`** (`app/app-state/useToast.tsx`) — toast notifications
- **`useApi()`** (`app/shared/api/useApi.tsx`) — singleton service instances
- **`useAuth()`** (`app/app-state/useAuth.tsx`) — user, tokens, sign-in/out

Side menu: from `md` up, `SideMenu` (`app/shared/ui/SideMenu/`) runs down the left of every signed-in page: a rail of places (`useMenuPlaces.tsx`), each an icon over its name, ending in the UTC clock, and beside it a 12rem panel (`#side-menu-panel`) listing what is inside the place the current route belongs to. The places are a pilot's Home, Flight, Airports, Logbook and Postcards; Operations' Flights, Reviews, Census and Catalogue; an Admin's Reviews. A route belongs to a place when it is one of the place's links or a page inside one (`isWithin`, whole path segments). A count on a place or row is waiting work only (new postcards, delay reports, data changes), never a summary figure. A place with a single page (Home, Postcards, Airports, an Admin's Reviews) has no panel, and neither do routes that belong to no place (`/me`), so the page takes the room. The rail and the panel touch the outlet with no margin, so a rail item sits as far from the outlet as from the window's edge. Choosing another place opens its main page and its panel; choosing the open place again hides or shows the panel, as does `SideMenuPanelButton`, which sits in the panel's header while it is shown and at the start of the top bar while it is hidden (`isPanelHidden`, passed as `AppTopBar`'s `onShowMenu`), and `useSidebar` remembers that choice in `sidebar-collapsed`. The Flight place leads to the pilot's current flight, else their next one (`useFlightTab`, which the phone's middle tab reads too), and is dimmed with nowhere to go when there is neither. It and its panel read Flight, never the flight number, which the top bar already shows beside them. The page fills its panel: `FlightRecords` portals `FlightMenu` (the flight's seven views, the rotation the flight belongs to, the plan, on-board and records documents from `useFlightDocuments().groups`, and Cancel flight) into `ShellSlot.MenuPanel`, which is the only place those documents are listed from `md` up, and the flight page's AOC and ADS-B readings go to `ShellSlot.MenuReadings` at the panel's foot. Every row in a panel is `SideMenuRow`, and the pages of each place come from `menuLinks.ts`, which the phone's Profile page (`profileGroups`) builds from too, so a page added to a place shows on both. `useMapMaximize` offsets a maximised map by the rail alone or the rail and panel.

Shell slots: from `md` up, `AppShellBars` (`app/shared/ui/Shell/`) puts a top bar above the outlet, with the account menu (the name and email, Settings, the Discord community, the theme switch, What's new with the version, Sign out) at its right end, and a bottom bar below it that takes no room while empty. A page fills them, and the side menu's panel and readings, with `ShellSlotPortal` and `ShellSlot.TopBar`, `ShellSlot.MenuPanel`, `ShellSlot.MenuReadings` and `ShellSlot.BottomBar` from `app/app-state/useShellSlots.tsx`; the flight page puts its identity line in the top bar, a flight history page puts its own identity line there (`FlightHistoryTopBar`: the way back to the list, the flight, the date it was flown, the Closed badge and the History, Debrief and Documents switch), and `FlightRecords` puts `FlightBottomBar` in the bottom bar on both views: Declare emergency over Report diversion (`AbnormalActions`, stacked). For Cabin crew, `AppShellBars` renders `PinnedAirportsDrawer` (`app/features/airport/components/Drawer/`) in place of `AppBottomBar`, on every page: the pilot's pinned airports as one row of cards, the flight's own first in role order with their role (`pinnedInFlightOrder`), with `ShellSlot.BottomBar` at the row's end, so the flight page's actions sit after the cards. Choosing a card opens a modal `<dialog>` across the whole window, the side menu and top bar dimmed behind it like the side panel's documents, holding a sheet whose tabs are the same cards in the place they had in the row (`DrawerAirportTab`, the chosen one joined to the sheet by the `.airport-drawer-tab` rules in `utilities.css`; the row's left edge is measured on open), with "All airports" to the Airports library before them, and the airport's weather, ATIS, NOTAMs and map (`DrawerAirportSheet`). The dialog element stays rendered and closed, and opening calls `showModal()` before the content mounts: a Leaflet map created inside a closed dialog measures 0×0 and fits to its maximum zoom. It closes on Escape, its close button, the open tab, the dimmed window or a route change, returning focus to the card. On the map (`AirportBriefingMap`, framed on the whole airport outline) the pilot's own stand at that airport (`assignedStand`) is an indigo pin with ARR or DEP, drawn with the Stands layer off, fading out with the taxiways as the map zooms out, and left out of the stand layer; a stand opens `StandPopupCard`, which lists only the services the stand has, and a runway end's oval opens `RunwayPopupCard`; on the pilot's departure or destination `StandAssignActions` and `RunwayAssignActions` set it as the flight's stand or runway through the briefing's endpoints, within `canChange…ParkingPosition` and `canChange…Runway` and never an arrival one while the flight is diverted (`isFlightDiverted`, as on the briefing), and refresh the current flight. Runways are tinted by what they mean to the pilot: a runway the ATIS puts in use gets a green outline set 3 px off it and a see-through green tint over its asphalt; the flight's own runway there (`flightRunwayIds`) an orange outline and tint, unless the ATIS gives it for the same use (`runwaysConfirmedByAtis`), when it is the same green; a closed one is red with no outline. The tints are `color-mix` over the asphalt in `utilities.css`, and a length label sitting on the runway takes the same tint. Leaflet reads a path's `className` only when it creates the path, so the surface and outline polygons are keyed by their class, which redraws them when the runway's state changes. Runway ends carry Jeppesen-style ovals (`RunwayStatusLayer`, in `Map/Element` since every Leaflet map draws them) turned along each end's course and scaled with the runway's width on screen: green for a runway the ATIS puts in use, maroon otherwise, grey for every end while no ATIS is on hand (`atis: "missing"`), maroon for every end on a map that reads no ATIS (`"not-read"`: the flight maps and Operations' layout), and maroon for a closed runway too, whose pavement is red. An end out of view keeps its oval on the runway at the map's edge, and each runway's length sits on the visible part of it, beside the runway in the asphalt colour where the runway is too narrow on screen, at the first of a few spots clear of the other runways, labels and ovals. Both are placed in screen pixels on every `move`, so the icons are memoised and only their positions change while panning. Every Leaflet map draws the airport in the same pane order (`airportPanes.ts`, through `AirportPaneLayer`): terminals, then the pilot's stand pin, then the runway status outlines, then the runways, with the ovals and lengths in the marker pane above all, so a runway's asphalt covers another runway's outline where they cross and no stand or gate label covers a runway. A pane can exist once per map, so a layer that draws both airports of a flight wraps both in one pane. `leafletSetup.ts` (imported by `MapTileLayer`) widens Leaflet's SVG renderer to a whole view beyond each edge, because it redraws only when a drag ends and shapes dragged in from further out appeared only on release. Runway paint (`computeRunwayPlate`: threshold stripes by width in two groups, touchdown zone bars 3-2-2-1-1 from 500 ft with the aiming point at 1,020 ft, none within 60 m of the midpoint between thresholds, and for a displaced threshold a white bar across it with yellow chevrons over the displaced pavement; nothing on grass or gravel) is drawn by `ChartRunways` in one `SVGOverlay` per runway, in coordinates projected at zoom 22, because Leaflet rounds every path vertex to a whole pixel and metre-wide stripes then come out 0 to 2 pixels wide; the browser antialiases the overlay, so stripes fade on their own from a distance and a mark is only dropped below 2 device pixels. The live map draws the same plate as MapLibre fill layers, so it needs no such trick. Its colours are `CHART_PALETTES` in `mapColors.ts`, which hold the runway and terminal colours of the CSS rules, so change them together. MapLibre rounds a fill narrower than a pixel up to one, so the live map fades each paint mark in by its narrow side on screen (`markOpacity`, from `narrowAtZoomZero`) rather than drawing white blocks. The live map has no HTML markers, so its ovals are white text on a maroon halo. Leaflet paths take `className` and `interactive` only as top-level props: inside `pathOptions` react-leaflet 5 passes them to `setStyle`, which ignores them, so the runway styles never applied until they moved. Its data comes from `AirportBriefingsProvider` (`useAirportBriefings.tsx`, in `AppLayout`, Cabin crew only), which loads each pinned airport's details, runways, terminals, stands and gates once, its weather every `WEATHER_REFRESH_MS` while the tab is visible and its NOTAMs every `NOTAMS_REFRESH_MS`, so the sheet opens with its data. The API refreshes weather only for airports on an active flight, so a pinned airport no flight uses shows its last stored reports with their age. `usePinCurrentFlightAirports`, in `PilotLayout`, pins a flight's airports once when it becomes the pilot's current flight and records which it added under `pinnedFlightAirports`, so an airport the pilot unpins stays unpinned. Once the flight is no longer current (it closed or was cancelled, the only times the API clears `currentFlightId`), it unpins them again, except one the next flight uses, which it records for that flight (`settleFlightPins`). It waits until the current flight has loaded and acts on nothing after a failed load, because `currentFlight` is `null` then too. An airport the pilot pinned themselves, before or during the flight, is never unpinned. Below `md`, where the phone shell has the tab bar and no side menu or bars, the flight and flight history pages keep their inline headers and `BriefingRecordsStrip` ends the page with the documents and every abnormal action (`useMediaQuery(SHELL_BARS_QUERY)`). The dashboard's greeting stays in the page at every width: from 880px of hero width it lies in the room the hero's globe rises into, beside the globe, and under 480px beside the orb the globe becomes on a phone. The orb tier is the heroes' own (`ORB_HERO_MAX_WIDTH` in `Dashboard/Main/Hero/heroLayout.ts`) and the greeting and loaders follow it with `@max-[480px]:` container queries on the dashboard, so all three must move together. On the orb the Current location globe is a button that opens `GlobeSheet` (`press` on `LocationGlobe`, started at rest with `opensWithReplay={false}`), and the globe remounts when the tier changes, because the driver finds its hit target once. Below `md` the dashboard renders its cards as one column in its own order rather than the grid with CSS `order`, so focus follows what a pilot sees. The next scheduled flight and the current rotation come from `NextFlightProvider` (`useNextFlight`, in `AppLayout`), which the dashboard refreshes on each visit and the bottom navigation reads for its Next flight tab; it asks only for Cabin crew. The next flight is the earliest Ready flight Operations released to the pilot (`GET flight?captain=me&phase=upcoming`, `useNextScheduledFlight`), whether or not it is a rotation's leg, because only a flight's captain can check in to it; a Ready flight released to someone else, or to nobody yet, shows "Released to …" or "Awaiting a captain" in place of Check in (`mayCheckIn` in `model/policy/captain.policy.ts`).

Page headers: every other page header goes through `PageHeader` (`app/shared/ui/Shell/PageHeader.tsx`), which takes a plain `title` or a path of `crumbs` ending in the current page, plus the page's `actions`. From `md` up it renders into the top bar; below `md` it renders inline at the top of the page, title large, path as `Breadcrumbs`. Everything in the top bar stays at `text-sm`, buttons at `xs`. A path is built from the same helpers wherever it appears: `operatorCrumbs` (`app/features/operator/navigation.ts`, operators › operator › Fleet or Rotations), `airportCrumbs` (`airportSections.ts`, list › ICAO › section, for both the Operations airports and the Airports library), and `flightListCrumb` (`app/features/flight/model/mapper/flightListCrumb.mapper.ts`, the list that holds a flight for its status). There are no back buttons in page content; the path's links and the phone header's back arrow do that job.

Tables: the flights, delay reviews, airports, parking stands, fleet, rotations, cabin layouts and cargo holds lists and an aircraft's movements are `DataTable` (`app/shared/ui/DataTable/`): a generic table plus the cells each feature keeps in its own `components/Table/`. A column brings its header, which is its filter (`TextColumnFilter`, `ChoiceColumnFilter`, `GroupedChoiceColumnFilter`, `DateColumnFilter`, or a plain `ColumnHeading`), its `weight` (its share of the width) and its cell. `DataTable` measures its own width, because the side menu's panel changes the room it has: from 880px it is a table (a list with fewer columns can set `columnsFitFrom` lower), `isWideOnly` columns join from 1040px, and below that each row is the `stackedRow` the feature gives it, with the columns marked `isFilter` behind the Filters button. Filters, order and page live in the address (`useTableParams`), and changing any filter goes back to page 1. A page that opens from a list inside the same layout, such as Edit parking stand, carries `search` along, so closing it returns to the same rows.

The three flight lists are filtered, ordered and paged by `GET /api/v2/flight` (`useFlightPage`, `flightListQuery.mapper.ts`, which ignores an address value it can't read), because Flight history only grows. The others load the whole list and filter it in memory (`cabinLayoutService.fetchCatalogue` reads the cabin layouts 200 at a time, the most the API answers, because its own filters take only one whole code): `useFilteredRows` takes the feature's `TableFilter[]` (`model/calculation/*Table.calculation.ts`), which must be a module constant. The loader behind such a list skips a change of its own filter params with `revalidatesBeyond(paramsOf(FILTERS))`, or every keystroke would load the list again. Delay requests carry only a flight ID, so `useDelayReviews` takes their flights from the delayed flights of `GET /api/v2/flight` and asks one by one only for any that list leaves out. There is no list of pilots to offer, so `useCaptainOptions` offers the captains of the flights seen so far and looks up anyone else by a whole licence ID or email address. The airport list opens on Low (`opensOnBacklog`); an empty `quality` in the address means every grade, so clearing the filter sticks, and starting a search widens to every grade, whichever was picked, while a grade picked during a search narrows it.

A list's page draws `DataTable` from its first frame and never swaps it for a spinner or an empty state. `rows` is `null` until the list is first read, which draws gray placeholder rows (a column's `placeholder` names their shape, and they appear after 200 ms so a quick answer shows none); an empty list shows its `emptyRow` (an `EmptyRow`: drawing, title, one line, at most one action), and filters that match nothing show the shared "No … match these filters" row with Clear filters, or the list's `noMatchRow`. The placeholders and the message share one minimum height (`STAND_IN_HEIGHT`), so nothing moves when the answer is empty; `EmptyWithoutAJump` in `FlightTable.stories.tsx` checks it. The drawings are built on `EmptyRowIllustration`, except where a card's own illustration already shows the thing. `isLoading` only dims rows already there. A failed read still replaces the table with `LoadFailedState`.

`DataTable` renders its rows with `LinkedTableRow` (`app/shared/ui/Table/LinkedTableRow.tsx`), which puts a hidden link to the row's page over every cell, so the whole row is a real link: a click, a middle click, Cmd or Ctrl and Copy link all work anywhere on it, as the knowledge base asks. Those links are out of the tab order; the row's visible identifier is the keyboard way in. A row without a page of its own returns `null` from `rowHref` and is not a link.

An aircraft's movements (`MovementTable`, on its Overview tab) are its flights from `GET /api/v2/flight?aircraft=`, read 100 at a time, and its repositions from the route's loader, in one list by time. A reposition performed by a flight is left out, because the flight's own row shows that move. A flight stands at its actual off-block once it has one, and a reposition made at check-in stands directly before the flight it names, because a late check-in is recorded after that flight's scheduled off-block. The bar counts movements only when a reposition is listed, otherwise flights. The date names its year only when that year is past.

Scoped providers, mounted in `routes/AppLayout.tsx`: `useCurrentFlight()`, `useDataRefresh()`, `usePinnedAirports()`, `useAirportBriefing()`, `usePendingDelayCount()`, `usePendingChangeRequestCount()`, `usePostcards()`, `useSidebar()` and the shell slots. `usePostcards()` (pilot only) reads the collection on mount and on window focus, never polls, keeps only postcards whose art is ready, and owns the never-seen set, so the reveal fires once whether it opens from the dashboard card or on arriving at `/my-postcards`. `acknowledge(id)` marks a postcard seen as it is shown and updates the provider's state; if the mark fails, the postcard goes back to waiting. `useMapSettings()` (`app/app-state/useMapSettings.tsx`) is mounted separately in `routes/public/MapRoute.tsx`.

Live GSX counts: `useTrackedFlight` overlays the boarding and deboarding counts the Transponder serves on the pilot's own computer (`useLocalGroundFeed`, `GET http://127.0.0.1:<port>/v1/ground-handling` every 2 seconds, `app/features/flight/infra/localGroundFeed.ts`) on the ones the API stores, so every card reads the same numbers. It reads only while `canReadLocalGroundFeed` allows: the viewer is the flight's captain, the latest `flight.transponder-status` for the flight arrived within the last 45 seconds, says GSX is connected and names a `localFeedPort`, and a service is requested or performing. Only a service both sides report as performing takes the live counts; a count the feed lacks, the estimates and the state stay the API's, and a feed for another flight is ignored. The request carries `targetAddressSpace: "loopback"`, so Chrome asks the pilot once whether MyPreflight may reach apps on this computer; a denied `loopback-network` permission stops the reads, a pending prompt holds the first read without a timeout, and three failures before any answer give up until the port or the flight changes (after an answer, the reads slow to every 15 seconds instead). In dev the app and the feed are both on loopback, so Chrome never asks; only the deployed app exercises the prompt.

SimBrief plan revisions: `useFlightPlanRevisions` reads `GET flight/:id/flight-plan/revisions` for a SimBrief flight from creation until off-block, and again whenever the newest event of a type that can change the answer (found, accepted, rejected, boarding finished, off-block, cancelled, closed) changes, so a live position or any other event does not refetch it. `FlightPlanRevisionReview` shows the waiting revision as the orange button under the Preflight briefing's summary for the captain and as a notice under the flight header in the Operations flight layout, and both open `FlightPlanRevisionModal`, which renders the API's `changes` as they come: the app compares nothing itself. A loadsheet with `flightPlanRelease` came from an accepted revision, so `LoadsheetIssued` writes "by SimBrief, confirmed by the pilot" or "confirmed with Operations" from its `issuedById`, on the preliminary loadsheet too; events whose `payload.source` is `simbrief` and that have no actor read "From SimBrief" in the activity log instead of "Detected automatically".

OpenStreetMap enrichment: `EnrichAirportDataModal` never waits on a read. It starts one with `POST airport/:id/enrich/pull` (`startOpenStreetMapPull`), and `useOsmPull` asks `GET airport/:id/enrich/pull` every 3 seconds while the API answers `pulling`, then hands the state it settles in back to the dialog. Idle with a pull held loads the review from `GET enrich` (`fetchOpenStreetMapProposal`), which answers from that pull. With none held, `GET enrich` still reads OpenStreetMap itself for older app versions, behind a wait the dialog can't show, so the dialog calls it only once the state says `held`, Review again included; anything else is worded by `describeOsmPullFailure` from the failure's `reason`, never the HTTP status, and idle with nothing held after a read means the API lost it (a restart mid-read), not that it succeeded. The read carries on with the dialog closed, so on opening the dialog asks for the state first: a running read is picked up, a held pull opens on its review, and a failed one with nothing held shows why. The progress clock starts from the API's `elapsedSeconds`, never a server time. Apply stays disabled while a read runs, and a new review resets the selection (`useOsmSelection`'s pull number). One read brings the airport's records and its ground detail, and both are reviewed here: the ground detail is one change (`OsmResource.GroundDetail`), whose fields are counts per kind rather than values, and it alone starts ticked, because it replaces only what OpenStreetMap drew and never what was moved by hand. When it could not be read (`isGroundDetailRead` false) the review says so and the rest can still be applied. Every place that imports opens this dialog through `airportEnrichPath`; don't add a second read.

Ground detail: `/airports/:id/ground-detail` (Operations only, so left out of the pilot's `librarySections`) lists what OpenStreetMap holds beyond the runways, terminals, stands and gates, and moves any of it by hand. The section is `isFullWidth`, because the map and the list share a selection, so `AirportLayout` draws no map beside it, and its detail (about 600 kB of JSON at Frankfurt) is fetched by `useGroundDetail` when the tab opens, never in the layout's loader. `toGroundItems` turns the thirteen kinds into one `GroundItem` (a point, a line or an area, with the imported lines and the correction, if any), which is all the list, the map and the editor know. `GroundLayer` draws each tone as one path per shape and nothing in it listens to the mouse: a click picks the nearest element of the kind shown (`pickNearest`), because Frankfurt alone has 1,360 approach lights. Only the picked element has a handle, dragged or nudged with the arrow keys. A move is a draft until Save, and while there is one no other element or kind can be picked. Put back is a draft too, OpenStreetMap's own lines, and saving it deletes the correction instead of storing one. The layers draw plainly for editing; the look belongs to MyPreflight Map (`app/features/airport-map/`), so don't grow it here. The tab starts no read of its own: Enrich data opens the importer, and applying there remounts the panel (`importsApplied`). It only follows the ground read a new airport's automatic import runs (`GET …/ground-detail/pull`), through the same `useOsmPull`.

Airport data history (Operations): the History tab (`routes/operations/airports/AirportHistoryRoute.tsx`, `app/features/airport/components/History/`) lists `GET /api/v1/airport/:id/data-change` and is loaded by its own route, not the layout. It comes first in `airportSections`, but an airport still opens on `landingSection` (Runways). The API sends codes and labels; `dataChange.mapper.ts` words them, and a field whose values are both null (a position, an outline, a link) reads "Changed". The header's "Data updated" is the airport's `lastDataUpdate`, the only date of its kind.

MyPreflight Map: every flat map of an airport draws `AirportChart` (`app/features/airport-map/`) and there is no other drawing to fall back to: `AirportBriefingMap` (the airport drawer and the Airports library), the stand and runway pickers (`StandPickerMap`, `RunwayPickerMap`), Taxi out and Taxi in (`TaxiMap`) and Operations' `AirportLocationMap`. Until the airport is ready (`groundMap` or `useAirportMap` null) the map shows the basemap and nothing of the airport, never a plainer version first. An airport without imported ground detail, or whose read fails (`NO_GROUND_DETAIL`), is drawn from its own records in the same look. The In cruise and Oceanic map draws it with the Filters' Type set to Professional (see "Filters") and is the one that passes `needsTaxiways`, because it draws nothing at an airport without taxiways. The public live map (`/map`) draws it too, on MapLibre, through `LiveAirportChart` (see "Live map"). `loadAirportMap` reads `GET airport/:id/ground-map` with a plain `fetch`, no headers: the answer is public and the browser keeps it (`max-age`, `ETag`), and an `Authorization` header would cost a preflight and that cache. It then turns the answer and the airport's records into an `AirportMap` in one Web Worker (`infra/`), because rounding the corners of Frankfurt's 606 taxiways takes most of a second. The drawer's provider does this for every pinned airport as it is pinned, so a card opens on a finished map. `taxiwayPavement` works in tiles that overlap by a cell and are drawn as one polygon each: merging them would punch holes where they overlap, and one grid for the whole airport took ten seconds. Everything is drawn on three sheets (`layChartSheets`: the ground, the runways, the stop bars), one SVG each with a group per layer in drawing order. Leaflet gives every pane its own SVG four times the size of the map, and the 21 the chart had took 1.4 GB on a 2x screen, so Chrome left parts of the map undrawn. A new shape layer therefore gets a pane in `chartPanes.ts` and a place in a sheet's `layers`; without the place it falls back to an SVG of its own. Names and symbols are markers in ordinary panes above the sheets. The look is in `app/styles/airport-map.css`, all of it under `.airport-chart` or `chart-*` classes. `AirportZoomStages` fades the ground in by zoom; an airport too large to fit the frame at zoom 13 shows its ground that much earlier, so the opening view is never faded. Smooth zoom (`zoomSnap` 0, `redraw="on-rest"`) and redrawing during a drag (`drawsWhileDragging`, read by `leafletSetup.ts`) are set by `ChartMovement`, which every map but Tracking mounts: its own `MapEventsHandler` handles the wheel, because the map follows the flight, so `TrackingAirportChart` only takes the redraw during a drag. What it shows and why is in the knowledge base's `product/mypreflight-map.md`. A runway's `width` is null where OpenStreetMap has none: every drawing takes `drawnRunwayWidth` (or a ribbon's `width`), which falls back to `DEFAULT_RUNWAY_WIDTH_M` (45 m), and every figure is left out, so never print the drawn width.

Closures on MyPreflight Map: something is closed when the ATIS or a NOTAM says so. An ATIS more than 6 hours old says neither that nor which runways are in use (`isCurrentAtis`), because the API keeps an airport's last ATIS once no flight uses it: `useAtisChoice` answers `reports`, for the text, and `current`, the only one a map, a runway list or a chip may go by. The page owns that choice and hands it to `AirportAtisNow`, so its source switch changes the page's map too. `toReportedClosures` merges the closures of the ATIS the page shows (`AirportWeatherReport.closures`) with `GET airport/:id/closure` into `ReportedClosures`, each naming who says it (`source`) and in which words (`text`), and `closedGround` sorts them into what the map paints and what it can't (`undrawn`). Red means certain: in force now (`isClosed` true, or in the ATIS), for every aircraft, and a whole runway, a whole taxiway or a stretch whose two ends the map finds. Everything else is told in words, so nothing closed goes unsaid: `UndrawnClosures` lists it under the layer buttons of `AirportBriefingMap`, with the ATIS and NOTAMs nobody could read and a note when the NOTAMs didn't load. OpenStreetMap cuts a taxiway into pieces, so `closeStretches` traces a stretch along all pieces of the same letter, and `closedPavement` paints it with its share of the rounded corners, leaving an open taxiway that crosses it its own colour. `closedPavement` runs on the main thread, about 0.3 s for Frankfurt's longest taxiway and up to 1 s for its eight longest at once: it buckets strips by tile and keeps straight lines whole, and handing it every 1.5 m step again brings back a freeze of 7 s. `useClosedGround` therefore compares closures by their text, because they are read again every minute. A closed taxiway's letter sits on its closed part and is placed before the others (`isOnClosed`). A click on the red, on its letter or on a runway's oval outlines the closed ground (`chart-closed-outline`) and opens a popup with each ATIS and NOTAM that closes it, its end and its words; an unseen, wider line (`chart-closed-hit`) takes the click, because a taxiway is only a few pixels wide. `onOpenSource` turns the names into links where the page shows the ATIS and the NOTAMs: the library opens the tab with the id after the `#` (`useAskedId`), the drawer scrolls its own column. Tracking and Operations' `AirportLocationMap` read closures themselves (`useReportedClosures`) and open the same popup without links (`ClosedGroundPopup`). The stand and runway pickers only paint them, because a click there picks; the runway picker also names who closes a runway in its row, and a closed runway can still be picked. The colours are `--color-ground-closed` and `--color-ground-closed-dark`; a closed runway keeps the maroon ovals of one not in use, and has no outline until it is picked, not even the flight's orange one. A runway in use is asphalt with 25% green (`--runway-tint`), so its outline and ovals carry the colour. A NOTAM list's header gives the time NOTAMs were last checked with the FAA (`checkedAt`), or says they come with an imported flight plan where that is null.

Creating an airport: Create new on the Airports page opens `ImportAirportModal`, which takes only the IATA code (`POST airport/import`, `importByIataCode`) and opens the airport's page once the API answers; a refusal (the code taken, unknown to SkyLink, SkyLink down) shows on the field. "Enter the details by hand" swaps it for `CreateAirportModal`, the full form with its SkyLink fill, for an airport SkyLink doesn't know. The API reads OpenStreetMap after it answers, for this airport and for every airport a SimBrief import creates, so the airport endpoints answer `awaitsOsmUpdate` and `osmUpdateFailure` (`ManagedAirport`; the airports in a flight body, typed `Airport`, carry neither). `osmImportStateOf` sorts them into importing, retrying, failed and settled: `AirportOsmImportNotice` says which under the airport page's headline, with Enrich data when the import stopped, and `AirportOsmImportBadge` sits beside Enrich on the list's row. The failure's reason is worded by `describeOsmUpdateFailure`. While the airport waits, `useOsmImportWatch` asks `GET airport/:id` alone every 10 seconds and revalidates the layout's loader once the wait ends or the failure changes, instead of re-running the loader's six requests each time. Locally the API's scheduler is off, so an airport a SimBrief import created, seeded Orly included, waits for good.

An airport's type and passengers a year (Operations): both are set in `AirportFormFields`, in Create airport by hand and in Update airport details, and an airport imported by its code starts without them. They are on `ManagedAirport`, never on `Airport`, because a flight's airports leave them out: a form filled from one would save them as null and wipe them, so `UpdateAirportModal` takes only a `ManagedAirport`. The type select starts with Not set, because `ManagedFloatingSelectBlock` picks the first option for a value it doesn't know and would otherwise make every untyped airport a hub. The count, its year and its source are three text fields that go together or not at all (`schema.ts`, with the API's limits); the count may be typed or pasted with commas or spaces (`parsePassengerCount`). An FAA figure is boardings only and is entered doubled, which the form says. The History tab words these fields in `dataChange.mapper.ts` (`dataFieldValue`: a type by its name, a year without a comma). Pilots see both on the Info tab of an airport in the library, as on MyPreflight Maps.

Lists of airports hold no outlines, because outlines are nearly all of what the list would weigh and the catalogue is meant to grow past a thousand airports. Anything that looks an airport up in the whole list (pickers, rotations, the fleet, statistics, the Airports library's search) reads `airportService.fetchMarkers()` (`AirportMarker`), the light list the live map and MyPreflight Maps read too; only Operations' airport list needs `fetchAll()` (`ListedAirport`: the grade, the continent and the import state). A place that draws an airport from such a list uses `AirportOutlineAvatar`, or `LoadedAirportDiagramPlate` in the library: `useAirportOutline` reads that one outline when its element has been on screen for 200 ms, and `fetchOutline` keeps it for the visit. `Airport` with its `shape` comes only from one airport's own read, a flight or `GET airport/nearest`.

Airports library: `routes/pilot/airports/AirportLibraryRoute.tsx` owns the search query, because the page body under it remounts when the current flight loads, starts or ends, and works out where the pilot is (`useLibraryPlace.ts`): between flights the ground stop's airport and the next flight; with a current flight, inside an `AdsbProvider`, the departure until in cruise, the destination from taxi-in and otherwise the aircraft's last ADS-B position, waiting for one at most `LOCATING_TIMEOUT_MS`. `useNearestAirports` asks `GET airport/nearest` again only when that airport changes or the aircraft has moved `NEAREST_REFETCH_DISTANCE_NM`, because the API reads every airport uncached for it; it keeps the last list meanwhile and the heading names the place that list was measured from. A search that finds nothing offers the closest airports (`closestAirports`): a code one letter away, or the nearest names. Every search compares text without marks (`plainText.ts`). The airport drawings come from `airportDiagram.calculation.ts`, plain SVG paths per `DiagramSize`, coloured by the `.airport-diagram` variables in `utilities.css`. A pinned tile reads its local time from the library's list and its runways and outline by id, so the stored pin holds only what names the airport. An airport's page (`AirportPreviewLayout.tsx`) is its map with the airport's information in one panel over it: from 1180px the map fills the outlet (`data-full-bleed`) and the panel lies over its start, below that the map stands above the panel and the page scrolls. The panel's tabs are routes (`librarySections`: Info, Weather, ATIS, NOTAMs, Runways, Terminals, Stands, Gates), which read everything from `useAirportPreview`, and the page's own address opens Weather (`libraryLandingSection`), not the first tab; the panel is wide enough for all eight, and a ninth would need more; the local time is in the header, so Info leaves it out; `resolveActiveSection` takes the list to look in, because Operations' pages have other tabs. The map stays mounted while the tabs change. `coveredStart` tells `AirportBriefingMap` how many pixels the panel covers, so the airport is fitted, the layer switches stand and an opened card is panned beside the panel, never under it. The weather, ATIS, NOTAMs and map are the drawer's components (`app/features/airport/components/Briefing/`). They read a METAR or TAF with `metar.mapper.ts`, decoded against the report's `lastFetched` so an old report keeps its month, and leave any group they can't read in `unread`, which the raw report marks rather than guesses; `flightCategory` uses the US thresholds. `utilities.css` is not in a cascade layer, so a Tailwind class loses to any property its rules set: `.sky-band-clouds` sets `inset-inline`, which is why the search band moves its clouds with `start-[39rem]!`.

`useLocalStorage()` is a generic persistence hook in `app/shared/hooks/`, not app state — `useMapSettings` and `usePinnedAirports` are built on it.

### Route Structure (`app/routes.ts`)

Routes use React Router's compositional config API (`layout()`, `route()`, `index()`). Key layouts:
- `AuthLayout` — sign-in/out, email confirmation, Discord OAuth callback, and `/activate`, where a signed-in user approves a Transponder sign-in. The Transponder opens `/activate?code=BCDF-GHJK`, so the path and the `code` parameter must not change. `/confirm-email?token=…` is the link the API mails for an email change, so its path and `token` parameter must not change either; it needs no session, because it's often opened in another browser. `ConfirmEmailRoute` submits once (`hasSubmittedRef`: the dev double mount would spend the single-use token twice and report the success as an invalid link), then calls `clearSession()`, not `signOut()`: confirming revokes this session too, and signing out with the revoked token would refresh, fail and reload to `/sign-in` over the confirmation
- `/sign-in/maps?state=…&code_challenge=…` (`MapsSignInRoute`, in `AuthLayout`) signs people in to MyPreflight Maps, another site: Maps sends the visitor here, someone signed out signs in first and comes back through `returnTo`, and the page trades the challenge for a single-use code (`POST auth/maps`) and leaves for the address the API names, with the code and the same `state`. The app never sends a token to Maps, and never takes the address to return to from the URL. Maps' own code builds this address, so the path and both parameters must not change, and it must not move under `/auth/`, which `signInReturn.ts` refuses as a place to return to. Any role may use it. Maps then holds a session of its own (`AuthClient.Maps`), listed under Signed-in devices; signing out of one leaves the other signed in
- `MapLayout` — the live map of every public flight (`/map`) and one flight's public page (`/map/:id`), no auth
- `AppLayout` — authenticated wrapper (side menu, bottom nav, toasts), wraps `AuthGuard`. Its index `/` is the dashboard: the pilot dashboard for Cabin crew, a redirect to `/flights` for Operations and to `/data-changes` for Admin. Signed-out visitors land on `/sign-in`. The old `/dashboard` address redirects to `/`, because iOS home-screen installs keep the start URL they were installed with
- Return after sign-in: `AuthGuard`, and a failed token refresh, send the visitor to `/sign-in?returnTo=<path>`, and password, Google and Discord sign-in all land back on that path (Discord carries it through the OAuth round trip in its stored flow state). `app/shared/lib/signInReturn.ts` accepts only same-origin paths outside `/`, the sign-in and sign-out routes, `/confirm-email` and `/auth/*`; anything else falls back to the role's landing page
- Flight views — `/track/:id/:view?` shows one of seven: `preflight`, `taxi-out`, `cruise`, `oceanic` (only when the plan crosses an oceanic sector; from 30 minutes before the entry to the exit), `approach`, `taxi-in` and `debrief`, and without a view the one the flight is in (`currentTrackingView` in `app/features/flight/model/calculation/trackingView.calculation.ts`). `useTrackingView` moves the page on when the flight does, once per step: a pilot who goes back is not pulled forward again, and while they are touching the screen `ReadyBar` offers the next view instead (`usePilotAttention`). In the air the view depends on the planned route, so nothing moves before that has been read. `FlightTrackingDashboard` picks the page; In cruise and Oceanic are one page (`EnRouteView`), so their map stays when the pilot goes from one to the other, and at takeoff Taxi out is kept above it while its map pulls back (`ViewLayer`, `viewLeaving.ts`), instead of the usual cross-fade. A view with a map is a `MapViewLayout`: the map, and its cards outside it on the right, which fold away (kept in `tracking-view-cards`); anything that opens over the map is a window inside it (`FloatingWindow`). Preflight and Approach have no map. Taxi in stays the current view after on-block, with deboarding and closing the flight on it, and closing opens the debrief. Documents open in a side panel addressed by `?document=<slug>`, and the PIL's filter by `&request=<SSR code>`, over any view (`useFlightDocuments` builds the addresses for the view the pilot is on). Every address from before the seven views (`tracking`, `briefing/…`, `ofp`, `passengers`, `delays`, …) resolves to the view or document that holds it now (`RETIRED_TABS`)
- Approach — `PlannedApproach` leads with the top of descent, the arrival, the approach and the landing, all in one size, and nothing on the view repeats altitude, ground speed or the next fix. The arrival is the plan's last airway into the destination. SimBrief names the runway but never the kind of approach, so "ILS" comes from the current ATIS when it names an approach for that runway (`atisApproach.mapper.ts`), and without one only the runway shows: never guess the kind from the runway having an ILS
- Oceanic entry time — `useOceanicEntry` starts from the flight plan's and keeps the pilot's own in this browser only (`oceanic-entry-time`), because the API has no field for it. `withEntryAt` moves the whole crossing with it, and the top bar shows it as a large figure with its countdown under it (`TimeAhead`) from preflight until the crossing is behind, or until the flight diverts or lands
- Debrief (`app/features/debrief/`) — how the captain flew the takeoff and the landing, from the recording the Transponder sent (`GET /api/v1/flight/:id/profile-recording`, captain only). One `DebriefView` serves two addresses, because an ended flight redirects out of `/track`: `/track/:id/debrief` (`TrackingView.Debrief`, a side menu row under Tracking, dimmed until takeoff) and `/flight-history/:id/debrief` (`HistoryView.Debrief`). Everything on the page is worked out in the browser from the raw samples (`model/calculation/debrief.calculation.ts`), with the runway's stored coordinates read as its landing threshold unless the recorded displacement and the runway's length show they are the pavement's end (`runwayFrame.calculation.ts`). Three readings are deliberate: the sink rate comes from the altitude's slope or the simulator's own touchdown value, never `verticalSpeed`, which trails the altitude by about a second; touchdown and lift-off are the change of `onGround`; and a flap setting held for a moment is dropped as a stray value. The page states figures and never grades them. The charts zoom like the vertical profile (`usePlotZoom`, `usePlotGestures`, `zoom.calculation.ts`): the card's zoom buttons, ⌘ or Ctrl with the wheel, a trackpad or touch pinch, + − and 0 on the focused chart, and a drag or sideways scroll to pan. A plain wheel is left to the page, which scrolls, and the value scales refit to what is in view, because the last mile of an approach is flat on the whole approach's scale. A view is a share of the axis (`PlotView`, `null` for the whole), so an axis may run either way. The page is wider than the others: `data-wide-page` lifts `AppLayout`'s column from 1280px to 112rem and makes `main` a size container, which `PART_CARD` (`debriefLayout.ts`) reads as `100cqh` to give the takeoff and the landing half of it each. `DebriefParts` measures its own width and shows both from 960px, one behind a switch below that; keep that number equal to the `60rem` container variants. With `isFitted`, `PlotStack` sizes itself to the height it is given; the dials keep theirs, and `RunwayTrack` takes what is left of the first column. A row's colour comes from its `PlotTone` through `plotTone.ts`, which the dials read too, so a measurement keeps one colour everywhere. The history page leaves its times card off this view, so both halves fit. `DebriefPartView` holds the one moment every `PlotStack` and the runway share, so a chart that should follow it takes `at` and `onPick`. The ground beside the runway is the airport's public ground map (`GET airport/:id/ground-map`), placed in the runway's own frame by `runwayGround.calculation.ts`, which also finds the exits (a named taxiway's centreline crossing the runway's edge) and the one taken: the exit on that side whose centreline the last seconds of the track follow within 40 m. An airport without imported ground, or whose read fails, draws the runway alone and marks the exit without a name; the debrief never waits on it to fail. Every card is a `TintedCard`, its charts and figures in tiles, and so are the empty, failed and loading states
- `OperationsLayout` / `PilotLayout` — role-specific nested layouts; `AuthGuard` takes `allowOnly` (one role or a list) to gate by role
- A pilot page that mirrors an Operations one takes its own path, because two routes can't share a path behind different role guards: `/my-postcards` beside `/postcards`, `/airports-library` beside `/airports`. The visible label stays the same
- A page whose filters live in the URL (`/airports`, `/postcards`) fetches once in the component and filters in the browser, not in a `clientLoader`: `setSearchParams` is a navigation, so a loader would refetch on every keystroke
- `ReviewLayout` — shared by Operations and Admin; holds the data change review queue at `/data-changes`, which is also the Admin landing page
- Flight history (`PilotLayout`) — `routes/pilot/history/FlightHistoryLayout.tsx` wraps the list and the flight pages in `FlightHistoryStageProvider` (`app/features/flight/hooks/useFlightHistoryStage.tsx`), which keeps the history, the filter, the hovered and selected flight and the cameras across both. The history is one answer (`GET /api/v1/user/me/flight-history`, `fetchMyHistory`): every closed flight the pilot captained, with both airports' cities and positions, the block times and the path flown outlined by the API; cancelled flights are not part of it. The layout also renders the narrow list (`FlightHistoryPanel`) over a full-bleed globe (`FlightHistoryStage`) and keeps both mounted while a flight is open, so `/flight-history` itself renders nothing; below 768px the globe is a card above the list. The list groups the flights by the month they left the stand, each month with its flights and block time (`historyMonths`), and a row reads the fin, flight number and route, block time, the two cities and the ICAO date. A postage stamp (`FirstLandingStamp`) marks a pilot's first landing in a city: the flight ids come from the pilot's postcards (`firstLanding`), and the list loads without stamps when the postcards fail. The search finds flight numbers, airport codes and names and cities, ignoring accents, and a chip for each airline flown filters to it, by its fin and IATA code, or the code alone where the app has no fin (`flightHistory.calculation.ts`). The rows follow the search as it is typed; another airline fades the list out (100 ms), swaps its rows at `transitionend` and fades them in (160 ms), and the globe's routes do the same through MapLibre paint transitions (`useRouteFade`), changing their data only while they can't be seen: a GeoJSON source loads new data off the main thread, so moving a route between sources while it shows makes it flicker. The stage sits on a quiet sky tint (`history-sky`), which the flight page's globe shares so opening a flight doesn't change its colour. The globe draws grey the latest 30 flights shown (`HISTORY_LATEST_DRAWN`) and every other one whose row has been in view (`historyDrawnFlights`): `useRowsInView` reports the rows coming into view with an `IntersectionObserver`, which the list's own scrolling clips from 768px and the page's below, and the stage keeps every row seen (`rowsSeen`, `withRowsSeen`), so scrolling only ever adds routes and nothing drawn goes away, a phone parking the list under an open flight included. Scrolling only changes the data of the one line source, so the routes already drawn never blink; the fade above is for another airline or search. A route is the API's outline, unwrapped across the antimeridian; a flight with no path recorded draws nothing, never a great circle, which would read as a route never flown (`historyOverview.calculation.ts` and `historyOverview.mapper.ts`). The hovered or focused flight is drawn in Signal Indigo with its airport codes; hovering a line on the globe highlights its row, clicking it opens the flight. Opening a flight from 768px is a handoff without a view transition, because a view transition stops painting while React renders the flight page and the globe would freeze: the stage flies to the flight framed between the flight page's cards and profile (the page reports its real insets through `reportFlightInsets`), the list slides out with a CSS transition, and the cards and profile slide in with CSS animations (`data-entering`, on their children, because the wrappers are measured). `HistoryMapBox` waits until the stage has landed (`GLOBE_GLIDE_MS` after the click) before creating its globe, so shader compiling and style setup stay out of the flight, keeps the map transparent until that globe has opened at the stage's live camera and settled, then fades it in and parks the stage. Going back by the breadcrumb is still a view transition; the old cards fade out (`history-cards`, `history-profile`). Pointing at a row for 120 ms loads its flight and stored path, and opening a flight waits for that load, at most 1.2 s, before it navigates, so the flight page usually opens from the cached flight and path (`HistoryFlightProvider` `initialFlight` and `initialPath`) without a loading state. Going back glides the parked stage from the flight page's camera out to the overview, and the list keeps its scroll position (the panel's own scroll from 768px, `<main>` below). Hovering only swaps the indigo layers' data: the grey line sources stay the same objects and rows are memoised. `/flight-history/:id/:view?/:tab?` is a closed flight, built like the Tracking view frozen at on-block: History (the default, no slug) is the full-bleed map with the vertical profile docked at its bottom, Documents (`/documents/<tab>`) holds the briefing it was flown on. `app/features/flight/model/mapper/historyView.mapper.ts` resolves the slugs and redirects to the canonical path. Tracking redirects a closed flight here. The header opens with a `Flight history › <flight number>` breadcrumb, "Flown <date>" and the Closed badge, so the page never reads as a live flight; from `md` up it is the top bar's line, which leaves out the arrival punctuality the times card already shows and drops the cities when it runs short of room
- Aircraft history (`PilotLayout`) — `/aircraft-history` is every airframe the pilot has checked in on, once each, in one answer (`GET /api/v1/user/me/aircraft-history`, `fetchMyAircraftHistory`): the latest check-in first, with every flight on it, its airports' cities and positions, where each flight landed (`landingAirport`, the diversion airport when it diverted, null before on-block) and the aircraft's `lastAirport`. The page fetches once (`useAircraftHistory`) and filters in the browser, with the search and the airline in the URL (`q`, `airline` as a lowercase ICAO code). `aircraftHistory.calculation.ts` derives the block time of the flights that reached on-block, first and last flown by off-block, the routes (one per departure and landing airport, in flight order) and where the aircraft is now (`aircraftWhereabouts`): with the pilot while the latest flight hasn't landed, where they left it while `lastAirport` is the latest landing, otherwise moved since, or not recorded. The band (`AircraftHistoryBand`) holds the totals, the search and the airline chips (`AirlineChip` in `app/features/operator/components/`, shared with Flight history); the airframes stand in line by airline, the airline of the most recent check-in first (`AircraftHistoryAirlineSection`, `AircraftHistoryCard`). `/aircraft-history/:id` reads the same history for the hero, the flights and the routes on a globe (great circles, since the history carries no paths, with the airport codes in a MapLibre symbol layer so codes that would collide are dropped), and the aircraft for the specifications (type, cruise speed, ceiling, wake category, SELCAL, ETOPS threshold, base) and the hold (`useFlownAircraftDetails`), each part with its own loading and failure. The page leaves out Operations' technical status card, whose MEL, defect and condition rows are fixed text until the technical logbook exists, and the current status card, since the hero already says where the aircraft is. A card and the hero name one "Flown" day when every flight left the stand the same UTC day, and say "Not yet off block" before the first one did (`flownOnOneDay`). The art stands on its line by type: `AIRCRAFT_ART_BELOW_WHEELS_PERCENT` (`aircraftArt.model.ts`) is how much of each art image's width lies below the wheels, measured from the 1200 px PNGs, and `aircraftArtBelowWheels` crops that much, so a new type's art needs its entry or falls back to the smallest band
- Rotations (`PilotLayout`) — `/rotations` and `/rotations/:rotationId` are the cabin crew's own pages; Operations' rotation pages and the components they share (`RotationCancellationNotice` included) are separate and keep their own look. A leg is timed in `rotationTimeline.calculation.ts` (`timeLegs`): a flown leg takes its actual off- and on-block and its path from the flight history (`GET /api/v1/user/me/flight-history`, joined on the leg's flight id by `useFlownLegs`), the current flight's leg takes its timesheet through `resolveBlockTime`, and every other leg, or a flown one missing from the history, keeps the schedule the rotation stores and says so (Est. or Sched., `blockEventLabel`, which also keeps "off‑block" from breaking at its hyphen). A cancelled rotation marks every leg not yet flown cancelled. The rotation page fetches the history in its `clientLoader` beside the rotation, so it opens once with the actual times, and the list fetches it in the component; both reload it when the current flight changes. The timeline's axis stretches to take in now only while a leg is still to fly and now is within 12 hours of the rotation (`NOW_REACH_MS`). One leg lights everywhere: `PilotRotationDetails` holds the highlighted leg id and hands it to the timeline, the legs and the globe, each of which reports pointing and focus back

### Code Style

- **No comments. Ever.** Do not write code comments under any circumstances — no explanatory comments, no section headers, no "why" notes, no JSDoc, no TODOs, and no lint-suppression comments (`biome-ignore`). Code must be self-explanatory through clear names and structure. If something seems to need a comment, refactor it instead (rename, extract a well-named function/variable, restructure). Write like a senior engineer, not a learner narrating their work.
- **No inline object types on parameters, return values or props.** Never write `function Card({ title }: { title: string })`, `options: { value: string; label: string }[]` or `): { shown: boolean; dismiss: () => void }`. The component a file is named after types its props as `type Props = {…}`; any other component in the file uses `type <Component>Props`. A function that reads a few values takes them as plain parameters. Anything else gets a named type, preferably an existing model narrowed with `Pick`. This holds in `stories/` and `.storybook/` too.

### Component Conventions

- **Named exports for components**: `export function MyComponent() { ... }`
- **Route modules are the one exception** — React Router requires `export default` for anything referenced from `app/routes.ts`. Nothing under `app/features/` or `app/shared/` uses a default export. Storybook stories need one too, which is why they live outside `app/` (see "Storybook").
- **PascalCase** directories and files for components
- Managed form blocks in `app/shared/ui/Form/Managed/` (`ManagedInputBlock`, `ManagedSelectBlock`, `ManagedDateTimeInputBlock`, …) wrap Formik fields with consistent styling — use them instead of raw Flowbite inputs
- Flowbite component overrides belong in `app/styles/theme.ts` (`createTheme`), not per-call `className` or `data-testid` selector hacks
- Enum-to-label translation goes through `toHuman` (`app/i18n/translate.ts`), backed by each slice's `i18n.ts`
- **Nothing past the screen's edge.** `<main>` is `overflow-y-auto`, which makes it scroll sideways too, so on a phone anything laid out past its edge, shown or not, lets the whole page pan. Take what isn't shown out of the layout (`hidden`, not `opacity-0`, as the globe does with the parked aircraft until the stand view), keep a label beside a point inside its frame (the globe's airport codes move to the dot's left at the right edge), and give an `overflow-x-auto` wrapper `relative` when it holds an absolute child such as an `sr-only` heading, which otherwise escapes the scroller. Tooltips wrap at the screen's width (`theme.ts`). A phone story framed with `onPhonePage` checks this with `expectPhonePageFits`, or `expectPhonePageFitsThroughIntro` while a hero's globe rises and replays

### Storybook

Storybook 11 (`@storybook/react-vite`) documents components in isolation. Config is in `.storybook/`, stories in
`stories/`, with `stories/Introduction.mdx` as the landing page.

- **Sidebar:** it follows the app, not `app/`. Each component sits where a pilot meets it on screen: `Home` (the
  dashboard), `Current flight` (the flight page: top bar, Tracking with the flight's views and their cards, Briefing with
  the Preflight page, Records, Documents), `Collection` (Postcards), `Library` (the Airports library), `History` (Flight history),
  `Live map` (the public map at `/map`), `Account`, `Change requests` (the review queue Operations works through),
  `Operations` (the pages only Operations reach: a flight's Operations pages,
  airports with their terminals, stands, gates and runways, operators with their aircraft and rotations, postcards),
  `Sign-in`, `App shell` (the side menu, the bars, the phone's tab bar and Profile page, the update notice) and `Shared`. A component
  that appears in several places sits in the first one a pilot reaches. Folders mirror the title in kebab case
  (`Current flight/Briefing/Preflight/Airport card` is `stories/current-flight/briefing/preflight/BriefingAirportCard.stories.tsx`).
  `storySorts` in `.storybook/main.ts` lists every group and component in the app's order: phases by the flight's
  lifecycle, documents in `BriefingDocument` order, cards and page sections top to bottom, modals by the step that
  opens them. A new story goes into that list at its place. Storybook 11 ignores `parameters.options.storySort` in
  `preview.tsx`, so the order lives in `main.ts`.

- **Vite config:** Storybook reuses `vite.config.ts` and strips the React Router, prerender and PWA plugins in
  `viteFinal`, since those only work inside the app. Fonts come from `.storybook/preview-head.html`, the same Google
  Fonts link `root.tsx` adds. Telemetry is off.
- **Providers:** every story renders inside a data router (`createMemoryRouter`, so `useRevalidator` and
  `useNavigate` work as in the app), `ToastProvider`, `ApiProvider` and Flowbite's `ThemeProvider` with the app theme.
  The toolbar's Theme switch calls Flowbite's `setMode`, so `useThemeMode()` readers such as the map tiles follow it.
  react-toastify's container lives in the app root, not the preview, so a story never shows a toast: a play asserts
  the call that would have raised it. The preview's `beforeEach` hides `document.startViewTransition`
  (`stories/support/viewTransitions.ts`), so a `viewTransition` navigation is a plain one: in headless Chromium a view
  transition crashed the page, and every test in its file with it.
- **Fixtures:** `stories/fixtures/flights.ts` builds `Flight` objects from two trimmed seeded flights (AA4912 BOS–PHL
  passenger, AA2021 FRA–JFK cargo, also re-pointed JFK–HKG as a polar route) and lays the timesheet out around the
  current time for a given status, delay and block-time delta. `trackedFlight()` builds a `TrackedFlightContext` value with Storybook spies for every action;
  `TrackedFlightContext` is exported from `useTrackedFlight.tsx` for this. `stories/fixtures/postcards.ts` builds
  postcards around two pieces of real art (Cape Town and Copenhagen, in `stories/fixtures/postcards/`), so the
  Postcards card and the envelope ceremony show art as a pilot sees it. `albumPostcards()` adds eight more cities as
  flat generated posters (an SVG data URL each), so the Postcards page has a wall; they are placeholders, not art.
- **No live ADS-B:** a global `beforeEach` answers every `GET /api/v1/flight/:id/live-path` request from the story's
  `adsbTrack` parameter, or with an empty track. `.env` points the API at production, so never remove this guard. Other
  API calls are not stubbed: a story that makes one serves it with `withApi`.
- **Tests:** `@storybook/addon-vitest` turns every story into a Vitest test in headless Chromium. A story passes when
  it renders without throwing and its `play` function, if any, passes. `waitFor` and `findBy…` wait up to 3 s
  (`asyncUtilTimeout` in `preview.tsx`), not Testing Library's 1 s: the suite runs in parallel, and under that load a
  validation message or a submit can take longer than a second to land. Story tests have their own `vitest.config.ts`
  rather than a `test` block in `vite.config.ts`: the app config carries the React Router and PWA plugins, and
  Flowbite's plugin watches the source tree in serve mode, which keeps Vitest from exiting. The story tests don't need
  Flowbite's generated class list. Install the browser once with `npx playwright install chromium`.
- **Modals and side panels:** every modal and every side panel has its own story file, and every story in it has a
  `play` test. The file is titled after what the modal does, where it is first met (`Current flight/Records/Cancel
  flight`, `Operations/Airports/Gates/Remove gate`); each document the side panel opens has its own story in `Current
  flight/Documents/Briefing document`. A modal with no component of its own, such as a confirm written inline in a page
  component, gets its file through the component that opens it, and its play presses the button that opens it; so does a
  modal or panel that only one component opens, such as the crew and fuel plan panels of their briefing cards (`Crew
  card`, `Fuel card`) and Report predicted times through the timesheet. Each play opens the modal with `openedDialog`
  (`stories/support/modal.ts`), which waits for the entrance and for the modal's own initial focus to settle and then
  finishes the entrance's motion (under load the compositor can hold it at its first frame, a transparent panel, for
  seconds), then checks what it shows, that confirming calls the callback or the stubbed service with the exact
  arguments, and that Cancel and Escape close it without confirming. A routine confirm takes ⌘↵ and a red one never
  does; a story checks whichever applies, pressing it with focus outside the fields (`pressConfirmShortcut` moves it
  there), because ⌘↵ in a field of a form with a submit button submits the form whether the shortcut works or not. A
  modal that calls the API renders under `withApi` (`stories/support/api.tsx`) with every method it calls stubbed,
  because the preview's `ApiProvider` is real and a confirming play would otherwise send a real request.
- **Coverage:** every new component under `app/features/` or `app/shared/`, every component of a new feature slice
  included, ships with its own story file in the same PR, filed in the sidebar where it is first met and added to
  `storySorts`. Every story in it has a `play` test that checks what the component shows and does in that state, not
  only that it renders. A modal or side panel follows the rule above. A change to what a component shows or does
  changes its stories in the same PR. Route modules under `app/routes/` are covered through the components they render.
- **Documentation:** component and story docs go in `parameters.docs.description` (the no-comments rule applies to stories
  too). Each story says when its state occurs. Frame container-driven components with `atWidth()` and in-card components
  with `onCard` from `stories/support/frames.tsx`.

### Data Models

Domain types live in each slice's `model/<slice>.model.ts` (e.g. `app/features/flight/model/flight.model.ts`) and `model/<concept>.model.ts`. Most are plain types and enums; a few are classes (`Flight`) that parse API responses and expose getters that describe the record. Whether something may change is a policy, never a getter. Shared geometry types are in `app/shared/models/`.

Cabin and cargo drawings: hold proportions come from compartment volume, the one compartment figure that is the same in every variant. A deck's length is split by volume share, and its width is the widest accepted ULD base across every variant of the type (`acrossByDeckOf`); only a deck with no positions in any variant estimates its width from volume. The API gives no length, so lengths compare within one aircraft but not between types; every way of deriving one mis-ranked aircraft, so don't add one. The seat map turns AeroLOPA's vertical canvas nose-left by a rotation, not a mirror, so a seat's `rotation` (herringbone cabins run to about ±33°) applies unchanged. Counts and the drawing follow each seat's `cabin`: AeroLOPA's cabin descriptions can disagree on flexible cabins and are shown only as its prose. `GET /cabin-layout/{id}/seat-map` serves only the newest revision while a manifest pins the one it was seated against, so `newerSeatMapRevision` withholds the PIL drawing when they differ. A layout first stored since November 2026 has seats without positions (`x`, `y`, `width`, `height`, `rotation` and `reversed` null on every seat, because AeroLOPA stopped publishing them and the API keeps a map all positioned or not at all), so only a `PositionedDeck` reaches `cabinFrame` and `CabinDiagram`: `SeatMap` says the deck can't be drawn and keeps its cabins and seat table, and the PIL lists every passenger without a drawing (`isDrawable`). Load checks never encode IATA segregation rules: segregation comes from the manifest's `segregationAdvisories`, the app's own checks are only what the data supports, and a check without hold data is not applicable, never passed. Under `?status=` the cargo manifest keeps every unit and the whole-load `cargoKg` and `containerCount`; only the shipments, `shipmentCount` and `dangerousGoodsCount` follow the filter, so `OffloadStory` reads through `shipmentIndex`.

### Maps

Leaflet (react-leaflet) draws every map. Every route map can also draw on a MapLibre GL globe
(`app/shared/ui/Globe/GlobeMap.tsx`): the route chart, the In cruise and Oceanic map, flight history, the public flight
page, the rotation map and the Operations route map, plus the dashboard heroes' globe (`LocationGlobe`, in both the
Current flight and the Current location hero). The heroes' globe is the one map that is not a `GlobeMap`:
`LocationGlobeDriver` moves its camera frame by frame to replay the arrival or the flight so far and dive to the stand,
and draws the route, the flown track, endpoints and plane itself. The Current location hero replays an arrival flight
along its recorded path (`useArrivalPath`, `flownRoute`: resampled to 240 points, so a long-haul track of hundreds of
reports costs a frame no more than a short one) and mounts the globe only once that path has loaded, so the replay
never swaps its line midway; only a travel or a flight with no path recorded replays along the great circle.
MapLibre loads lazily (`LazyFlightGlobeMap`, `LazyGlobeMap` and the per-map `React.lazy` imports), so it never reaches the entry chunk;
`app/shared/lib/maplibreSetup.ts` points MapLibre at its worker through a `?url` import.

- **Route maps:** In cruise and Oceanic (`TrackingMap`) and flight history (`HistoryMapBox`) draw the same props-driven pair,
  `FlightRouteMap` (Leaflet) and `FlightRouteGlobeMap`, with `MapFixCard` in the column at their top left. Each box passes the flight, its
  track and the insets of its own floating cards. `aircraftPath` places the aircraft apart from the drawn track, so the
  history profile can move it to any recorded point without refitting the camera.
- **Vertical profile:** `VerticalProfile` charts a track's altitude (flight levels) and ground speed over UTC, from the
  actual off-block to the actual on-block or the plan's last fix, with taxi out and taxi in shaded and the plan's altitude
  dashed. It is a slider: pointing at it or using the arrow keys picks the nearest recorded point, and the map box puts
  the aircraft there. `FlightProfilePanel` wraps it with the legend, a readout, the zoom buttons and the
  share links; `HistoryMapBox` always docks it, floating at the bottom of the map from 768px and as its own card below
  the map on phones. In cruise and Oceanic keep it closed until the pilot presses Vertical profile on the map, and open
  it as a window over the map (`TrackingProfile`), once the flight has a plan or an airborne ADS-B point (the plan is
  laid from the expected takeoff, `resolveBlockTime`). No other view offers it. The time axis zooms: wheel or
  trackpad pinch around the pointer (a native non-passive listener, since React's wheel handler cannot prevent
  scrolling), two-finger touch pinch, mouse drag or sideways scroll to pan, + − and 0 on the focused chart, and the
  panel's zoom out, zoom in and whole-flight buttons. The window lives in the panel as a time range
  (`ProfileWindow`, `null` for the whole flight) and the pure helpers in `verticalProfile.calculation.ts` clamp it to the flight and
  to five minutes at least; the altitude and speed scales stay fixed while zoomed.
- **Controls on a map** are copied from MyPreflight Maps ([mypreflight/maps-app](https://github.com/mypreflight/maps-app)),
  class for class, and stay in sync with it: when either side changes one, change the other. Before drawing a new
  control on any map, look for it there first. `MapFilters` is its `FiltersButton` and `FiltersMenu`, `MapFilterTiles` its
  `LayerSwitches`, `MapZoomControl` its `ZoomControl`, `MapRoundButton` its `roundButton`, and `MapSearch` its search, where
  here a press shows a place and Select chooses it. All of them are in `app/shared/ui/Map/`. What a map shows or follows
  is always in the **Filters**, never a switch of its own on the map: route maps fill them through `RouteMapFilters`, and
  `AirportBriefingMap` with the airport's layers and counts, NOTAM closures on or off, and Follow on Taxi out and Taxi in.
  The app adds what Maps has no need for: a small Dim on a tile, a choice of one (`MapFilterChoice`) and a wider panel.
- **The airport map and MyPreflight Maps** share more than controls, and stay in sync the same way: `TrafficArrows` (the
  chevrons on the runways in use), `CompassButton`, `useMapTurn`, `mapTurn.ts`, `turnedLabels.ts` and `map-turn.css` (turning),
  `closestAirports`, `sunDay` and the Info tab's `AirportSignificance`. All of them live in `AirportBriefingMap` or the
  library, so the library page, the pinned drawer and the taxi maps have them and Operations' maps, which know no runway in
  use, don't. Three things differ here. `turnedLabels.ts` changes Leaflet's markers and tooltips for the whole app, so
  it leaves every map alone that `useMapTurnGestures` didn't make turnable (`isTurnable`); keep that check when copying
  from Maps. A turn goes around the middle of what the panel leaves free (`coveredStart`), where Maps asks its panel.
  And an ATIS stops colouring the map, chevrons included, after 6 hours, not 4.
  On a map that turns, what is on the screen is a frame point, never a container point: use `frameSize` and
  `containerToFramePoint`.
- **The weather of an airport someone opens** is brought up to date first (`POST airport/:id/weather/refresh`), because
  the API refreshes by itself only the airports flights use. Ask only for the airport that is open, never for every
  pinned one: the API takes at most 30 airports a minute from everybody together. A refusal changes nothing on the page.
- **Taxi maps:** `TaxiMap` lays the pilot's aircraft and the way it has taxied (`OwnAircraft`, `useGroundPath`) over
  `AirportBriefingMap`. The trail is wider than the painted centre line and has a pane above the runways, so it shows on
  both.
- **Live map:** `/map` (`app/features/live-map/`) is its own MapLibre map, `LiveMapCanvas`, in either projection, not a
  `GlobeMap`: it draws thousands of aircraft as one SDF symbol layer (`liveMapLayers.mapper.ts`), turned to their
  track, with the airports clustered under them (`GET airport/marker`, every airport's point, loaded once) and the
  selected aircraft in a one-feature layer on top. `useLiveFeed` reads `GET live-flight` every 10 seconds while the tab
  is visible and keeps the last answer when a read fails; nothing on the page treats a failed read as an empty sky.
  The feed is slim, about 380 bytes a flight, because thousands arrive every 10 seconds: a flight carries only what a
  row and a label draw, with its airports as ICAO codes. `toLiveFeed` (`liveFlight.mapper.ts`) takes their IATA codes
  from the airport markers, so the page shows nothing until both have answered, and a code the markers lack shows as
  its ICAO code. The aircraft type, the airline's logo and the track load only for the picked flight
  (`useLiveFlightDetail`): `GET flight/:id` when it is picked and again when it leaves the feed, and every 10 seconds
  while that read fails and the flight is live, and `GET flight/:id/live-path` every 10 seconds while the flight stays in the feed, both
  keyed on its id, so a refresh of the feed never reads them again. A `404` means its pilot hid it: the card says it
  is no longer shared and drops Track flight and the track. A link-only flight still answers, so it only leaves the
  map. The track is drawn under the aircraft (`liveTrackLine`), cut at the last report at the feed's position or else
  ending at it, so the line always meets the glyph. Report times are the sim PC's clock, so they are never compared
  with the browser's. Don't add a field to the feed for something only the picked flight shows; load it here.
  Zoomed in to 8 or more, the stage asks for the outline of each airport in view (at most 24, `useAirportOutlines`,
  `GET airport/:id`, read once per visit) and the map draws it, grey, or indigo for the selected airport
  (`liveAirportLayers.mapper.ts`, which draws nothing else of an airport). The airport card's "Show runways, gates and
  stands" reads the airport, its four lists and its ground map (`useAirportLayouts`, public services and
  `loadAirportMap`) and draws it as MyPreflight Map, the same `AirportChart` as every other map, once it is ready.
  `LiveAirportChart` is a see-through Leaflet map without controls, inside MapLibre's canvas container: over the canvas,
  under the flights' labels, and every drag and scroll over it still reaches the live map. `ChartCamera` holds it to the
  live map's camera, matched at the airport's own position rather than at the centres, which is why it sits within a
  pixel on the globe as well; while zooming it only scales the drawing and redraws once the camera rests, so never call
  `setView` per frame. The canvas is below it, so the picked flight's track and the aircraft over the airport are drawn
  again on top (`Traffic`), the same size as MapLibre's glyphs (`aircraftSize.calculation.ts`), and clicks still go to
  those glyphs. One airport is drawn at a time, from zoom 9, the one nearest the middle of the view
  (`chartedAirport`), and its outline, point and code leave the MapLibre layers meanwhile. A shown airport stays drawn
  after the card closes until hidden from the card, and a click on it brings the card back. The map frames the airport
  under the card (`airportFrame.calculation.ts`: MapLibre's `fitBounds` zooms out to a continent on the globe when the
  room is far off centre, as on a phone), and the card is anchored above the airport's northern edge, or held at the
  edge of the view once zoomed in past it. The map zooms to 17 for this. On a phone, picking an airport folds the
  flight list away so the card has room; the new map padding stops the ease to the airport part-way (MapLibre's
  `setPadding` is a jump), so `LiveMapCanvas` aims it again if the padding changes within the ease's time.
  While nobody is on a public flight, the panel lists the latest arrivals under its message (`RecentFlightList`): the
  8 public flights that came on block last, from `GET live-flight/recent` (`useRecentFlights`, read when the feed
  turns empty and every minute while it stays so, so a hidden flight leaves), with their IATA codes from the markers.
  Each row opens the flight's page; a diverted flight shows where it came on block. The seeded stack always has live
  flights, so the list shows only in the stories or with the feed faked empty.
  Which flights are in view is worked out from the data, not the rendered features: each position is projected,
  tested against the globe's horizon (`facesCamera`) and kept only outside the panel's inset, so aircraft hidden below
  zoom 11 (those on the ground) still count. The panel lists them by phase at 60 or fewer and sums them up above 80,
  keeping what it showed in between (`livePanelMode.calculation.ts`); a refresh may only switch it to the summary, so
  the list never jumps under the pointer. In the list, each flight in view gets a label on the map, placed greedily
  around its aircraft away from the controls (`labelPlacement.calculation.ts`); in the summary only the selected one
  does. Labels are DOM markers rendered through portals, because the basemap's glyphs can't draw the fins. A theme
  change replaces the whole style (`setStyle(…, { diff: false })`), so the sources, layers and the aircraft image are
  installed again on every `style.load`, and `styleimagemissing` adds the image back. The page is `LiveMapStage`,
  which takes the feed, the airports and the picked flight's detail as props, and reports the pick up, so Storybook
  drives it; `LiveMap` wires it to the API.
- **Projection:** a Mercator / Globe switch, in the Filters where a map has them and in the map top bar otherwise,
  stored per map under `map-projection.<map>` by `useMapProjection`; the globe is the default. The live map names it
  Globe | Mercator, globe first (`globeFirst`). Switching keeps the view: both renderers report a `MapCameraView` (the
  centre of the area below the floating cards, in Leaflet's zoom scale) and the other one opens there. MapLibre's zoom
  is Leaflet's minus one (512-pixel tiles), see `toMapLibreZoom` and `globeZoom`; the switchable Leaflet maps use
  `zoomSnap={0}` so the zoom carries over exactly.
- **Wheel zoom:** the switchable Leaflet maps never use Leaflet's scroll-wheel handler. With `zoomSnap={0}` it zoomed a
  fraction of a level per scroll (on macOS Leaflet divides wheel deltas by three times the pixel ratio, which the
  default whole-level snap used to hide), and it dropped every step that arrived during its 250 ms zoom animation.
  `useMapWheelZoom` (or the `MapWheelZoom` element, and `MapEventsHandler` on maps that follow) applies MapLibre's
  wheel maths at the globe's rates from `app/shared/lib/wheelZoom.ts`, so both projections zoom alike.
- **Zoom inertia:** on every map but Operations' `PointCoordinatesPicker`, `PolygonShapePicker`, `RunwayLocationPicker` and
  `GroundDetailMap`, which still use Leaflet's scroll-wheel handler, the zoom follows the wheel as a critically damped spring, 120 ms for a mouse wheel and
  80 ms for a trackpad (`INERTIA_MS` in `wheelZoom.ts`, both chosen by feel). It keeps its speed from one notch to
  the next and glides on after a pinch. `createWheelGlide` runs it, moves the map by levels still to go and never
  towards a remembered zoom, so a button or a flight in between cannot pull it back, and stops on a press. It asks for
  its next frame before it moves the map: a Leaflet map draws its basemap in the same frame (`redraw()` in
  `leafletVectorBasemap.ts`), and a step that ran after MapLibre's own frame drew it twice. Globes keep MapLibre's own
  scroll handler: `glideGlobeZoom` takes the wheel events and hands it small, smoothed ones, so it still sends one
  `zoomstart` and one `moveend` per gesture. With reduced
  motion a Leaflet map jumps straight to its zoom, and a globe is left to MapLibre's own handler.
- **Redraws while zooming:** a long zoom redraws the whole airport on the way, so that work has to fit in a frame.
  `PrecisePolyline` projects each shape once, scales it at every zoom and clips only shapes that cross the edge. Names are
  placed from `useDeferredValue(zoom)`, in a render of their own that the zoom can interrupt. Line widths follow the zoom
  at once, or they would jump a frame after the redraw.
- **Globe content:** `FlightGlobeMap` draws a flight on every flight map. Pure functions turn the same geometry the Leaflet
  layers use (great circles, ETP rings) into GeoJSON layers, and labels, chips and the aircraft into HTML markers with the
  existing CSS classes. Marker headings are computed on screen at the marker's position,
  because north is not up across a globe.
- **Aircraft and airports:** the flight's own aircraft is `AircraftIcon` on every map, ground or air, flat or globe, at one
  size. An airport is `AirportDot`, a dot with its ICAO code under it, indigo for the flight's, blue for ETOPS and red for a
  diversion; the code moves down while the aircraft stands there (`isAircraftAt`).
- **No airports on flight maps, unless asked for:** the In cruise and Oceanic map, flight history, the public flight page and the Operations route map
  draw an airport's dot and code and nothing else of it, flat or globe: no outline, runways, terminals, stands or gates. Oceanic also marks the ETOPS airports with a dot each (`airportDots.tsx`), which opens the airport's window in the map (`AirportWindow`). So do the airports at both ends of the route and a diversion's, on every route map that passes `onAirportClick`, and a waypoint opens `MapFixCard`: nothing on a tracking map that looks like a point ignores a press. An
  airport's ground is drawn by MyPreflight Map or not at all on them. Of these, the In cruise and Oceanic map alone can draw that ground (the
  live map, which shows airports as well as flights, draws one on request, see "Live map"): with Type set to
  Professional, `TrackingAirportChart` draws the flight's airport nearest the middle of the view (`airportInView`, from zoom
  11 and within 12 NM), one at a time, because the zoom stages are CSS variables on the map's container. It loads the
  airport when it comes into view, takes that airport's dot off the map once drawn, and draws nothing at an airport
  without imported taxiways. The route, the aircraft and the flown path stay above it (`airport-chart--under-track`).
- **Filters of a route map:** tiles for Flight data (great circle, filed route and ETP rings, greyed out where the flight
  has no data) and Airspace (FIRs, NATs and PACOTS), then Follow, Mode, Projection and Type. Type (Basic, the default, or
  Professional; In cruise and Oceanic only, kept on the device by `useMapType`) is a Leaflet chart, so choosing Professional
  switches the projection to Mercator and choosing Globe goes back to Basic. In Auto each view sets what the map follows
  and may set a few layers (`MapIntent`): In cruise frames the departure and the aircraft (Follow's Flown) without the
  rings, Oceanic frames the crossing with the rings and the dimmed tracks, and neither draws the great circle once a route
  is filed. Auto keeps every other choice. Changing a tile or Follow switches to Manual.
- **Drawing a route:** `routeStyle.model.ts` holds every width. The way ahead is the strong line, the filed route already
  passed is thin and faint, and the flown path keeps its altitude colours; both strong lines have a casing in the
  basemap's colour. The filed route splits at the aircraft only in cruise (`routeProgress`).
- **Names on a route map** (fixes, ETOPS circles and limits) show only where they have room beside the airports, the
  aircraft and each other, from the zoom `labelZooms` works out, so zooming in names more of them; from
  `EVERY_LABEL_ZOOM` all show. A new kind of name goes through it too.
- **Pseudo-fixes:** TOC, TOD and ETP are named in brackets, `(TOC)`, everywhere a fix name shows
  (`app/features/route/model/mapper/fixName.mapper.ts`). The API sends no fix type, so they are recognised by ident. The ETOPS plan's
  entry, equal-time, critical and exit points are diamonds on the route, named like fixes: `(ETP IN)`, `(ETP)`, `(CP)` and
  `(ETP OUT)`, from the same `routeFixMarks` list. They have no nav log row, so clicking one selects nothing and shows
  no pointer.
- **Times:** a UTC time reads `13:15z`, the `z` lowercase and muted like a unit. `FormattedIcaoTime` renders it, and
  the input unit, `FixFigure` suffix and `Line` unit are `"z"`; text that cannot be styled (summaries, tooltips,
  `dateToZuluStamp`) still writes the lowercase `z`.
- **Block times:** OUT is off-block, OFF takeoff, ON landing and IN on-block, in that order, on the timesheets, the
  departure and arrival cards and rotation legs. The timesheet story checks the gaps between them.
- **Altitudes:** from 18,000 ft up an altitude is a flight level, `FL330`, below it feet, `11,000ft`
  (`altitudeParts` in `app/shared/lib/altitude.ts`). `FormattedAltitude` renders the `FL` prefix and the `ft` unit
  smaller and muted (`ALTITUDE_MARK`), with no space before `ft`; `scale="feet"` forces feet for heights such as MORA,
  ceilings and elevations. The filed route's level chips carry the prefix the same way (`RouteFigure.prefix`). Text
  that cannot be styled (`formatAltitude`, `formatFeet`, tooltips, `aria-valuetext`) writes `FL330` and `11,000 ft`.
- **What a pilot acts on is on display:** a time, a countdown, a runway, a stand or a status is a labelled figure in the
  body of its card (`MomentFigure`, `TimeAhead`, `CardFigure`), with a time's countdown under it. Never put one in a
  card's corner (`aside`), in `TINTED_MUTED` or inside a sentence. A corner holds a button, or where the figures came from
  ("From the BREDA report").
- **Figure labels:** every label that names a figure or value, above it, beside it in a key/value row or after a count,
  is sentence case, `text-xs` and muted: `FigureLabel` or `FIGURE_LABEL` from `shared/ui/Display/FigureLabel.tsx`.
  `StatBlock`, `DataField`, `MetaRow`, `SpecRow`, `FactRow` and `FixFigure` (`FIXED_LABEL` adds `whitespace-nowrap`)
  all use it. The unit sits beside the figure rather than in the label, a figure has the same name everywhere (MFOB,
  ISA dev, AFOB, ΔEFOB), and the string is written in the case it reads in, since no CSS uppercases it. `FieldLabel`,
  bold uppercase, is only for section, card and group headings, and table column keys stay uppercase too. The NOTOC
  form keeps its uppercase labels, as on the paper form, and so do the phase track's step names, panel headers such as
  Runway and Parking stand, badges and chips.
- **Nav log:** `NavLog` lists the fixes in one run with no stage headings; the `(TOC)` and `(TOD)` rows are shaded gray
  instead (`isTopOfClimbOrDescent` in `fixName.calculation.ts`). No fix is selected until the pilot picks one (`selectedOrdinal`
  starts `null`). Clicking anywhere on a row expands it; the fix name stays the row's button for the keyboard, and the
  AFOB field stops its click so it only opens the modal. `FixDetail` wraps its content in `contain: inline-size`, so an
  expanded row takes the table's width and never widens the content-sized drawer. It is built like the fix card:
  `FixFuelReport` across the whole line (AFOB, ΔEFOB, Report time, and the Report button at the right end only while
  reporting is open), then `FixFigure`s on `FIX_GRID` with the fix card's names (MFOB, ISA dev), so their columns line up
  under the report line. It leaves out what the row already shows (leg distance, burn to here, stage), and each figure
  carries its unit beside it, not in its label. The FIR carries its name (`useFirName`), and the wind and temperature by
  level use the fix card's `WindLevels` table, highest first, split into two halves that sit side by side (top-aligned,
  so the shorter half keeps its row height) when the row has room and stack on a phone. `windRows` shades the fix's
  planned level and marks it `plan`; when no level matches, it adds the fix's own wind and OAT as that row. The first and last fix read as the airport with its assigned runway, `KBOS22L`, when they
  are the flight's departure and destination (`endpoints` in the route briefing state), and as the ICAO code alone while
  no runway is assigned; the maps and the fix card keep the plain code. A cruise fix where the plan starts a step climb
  carries `(S/C)` (`stepClimbToFeet` from `buildFixInsights`), the fix the filed route puts the new level on
  (`MALOT/M082F370`). Time, distance, fuel and burn cells hold two lines, the larger one above: ETO over ETE, distance
  flown over the leg's distance, AFOB over EFOB, ABRN over PBRN. ETO is `timeOverFix`: the minute of
  `expectedTakeoffTime` (actual once airborne, the planned time before, from `resolveBlockTime`) plus the ETE rounded as
  `formatElapsed` shows it, so the two lines always add up. AFOB and ABRN read as a muted dash until a figure is saved.
  ABRN is the takeoff fuel less AFOB: the final loadsheet's block fuel less taxi (`loadedTakeoffFuelKg`, so each
  `RouteBriefingProvider` gets the flight's `loadsheets`), or the plan's EFOB plus PBRN before one exists. There is no
  ΔFOB column; MFOB shows in the unfolded row. While reporting is open (`canReportFuel`), every row's AFOB is a field:
  it outlines like an input on hover and opens `FixFuelReportModal` for that fix. Every column but Fix shrinks to its
  figures, and Fix (`fill`) takes the spare width, so a short column such as Awy never stretches. Columns hide on the
  table's own width (`@container`): Fix, Alt, ETO and AFOB always, then ABRN, Awy, Dist, and Wind last, at widths
  measured with the widest figures (`LongestFiguresAtEveryWidth` checks every step). The briefing's drawer instead opens
  at `width="content"` and passes `sizing="content"`: the table sets its own width from its figures and columns join on
  the viewport (`JOINS_ON_VIEWPORT`, the container widths plus the drawer's padding), since a size-contained
  `@container` has no width of its own to give the drawer. It also passes `headerClassName="-top-4"`, because a sticky
  header in a padded scroller sticks below the padding. Above the table the drawer shows two `RouteEndCard`s, departure
  and arrival: the airport, its assigned runway and the SID or STAR, which `filedProcedure` takes from
  `parseFiledRoute`'s tokens, so it matches the route card.
- **Fix card:** on the In cruise and Oceanic map and flight history, clicking a fix's dot or name, flat or globe, opens
  `FixInfoCard` at the top left, under the search where there is one. It and `AirportWindow` are one `MapWindow` (`app/shared/ui/Map/`) in the same place, and
  opening one closes the other. It stays open until it is closed or another fix is clicked.
  `TrackingMap` and `HistoryMapBox` only keep whether it is open; the fix shown is the briefing state's selected one, so the card and the highlighted dot always agree. The card
  hides while the Filters hide the flight route. On the globe a clicked name wins over a fix dot under it, because the
  name is drawn on top. Other maps pass no `onFixClick`, so their names stay passive. Its figures sit in four sections,
  Meta, Flight fix, Fuel, and Wind and environment. The first three share one four-column grid (`FIX_GRID`) with each
  label above its value, so their columns line up through the card, and the wind levels read highest first. Inside a `MapWindow` those figures take the airport window's size and weight (`in-data-map-window:`), while the nav log's stay small. Fuel's
  heading names the flight plan as the source, and its Actual row below a full-width hairline uses the same columns, so
  the actual reads directly below EFOB. Each section folds from its heading. Wind and environment starts open where the
  planned level falls between the forecast's levels (`windRows` adds the plan row) and folded where it is one of them;
  SimBrief forecasts fixed levels (FL340, FL390 and so on), so most fixes open it. While folded, its heading stays pinned
  to the card's bottom on windows too short to show the whole card. Below a 360 px viewport `FIX_GRID` drops to two
  columns, because the four no longer fit.
  A fold made by hand survives switching fixes and resets when the card closes; until then a section follows its
  default for each fix (`FixSection` keeps the choice as `boolean | null`). The NavLog's expanded row keeps its own field grid and
  order. The header's arrows step through the nav log's fixes, so ETOPS points are skipped, and each step centers on the
  new fix at the current zoom. The center button does the same at Leaflet zoom 8, or stays closer if already closer.
  Both stop auto-center the way dragging does, because a following camera would pull the map straight back. They aim at
  the middle of the map's free area, measured from the card when pressed, so the fix isn't under the card or the
  floating cards. A focus request held when a map mounts is ignored, so switching projection doesn't fly back to an old
  fix.
- **Actual fuel:** while the flight is `in_cruise`, cabin crew save the fuel on board per fix through a small button in
  the fix card's Fuel section or the nav log's expanded row (`FixFuelReport`), which opens `FixFuelReportModal`, in
  tonnes; the API takes kilograms. The modal also takes the time the fuel was read, in UTC, which starts at the current
  minute for a new report and at the saved time for an update, so the field shows exactly what is saved; the API
  refuses a time in the future or before the actual takeoff. The time shows beside the figure in `FixFuelReport` and
  in its own column of `FuelReports`. Saving again replaces the figure and the time. The gate is the flight's status, not the fix's
  stage, so climb and descent fixes count too. Only the Tracking dashboard passes `canReportFuel` to
  `RouteBriefingProvider`. Saved figures show read-only everywhere else, and the nav log's AFOB reads as a dash until a
  figure exists. The Fuel card lists every report (`FuelReports`) through
  `usePlannedRoute`, so the briefing's Preflight phase, history and the Operations loadsheet page all need `RouteBriefingProvider`
  around the panel, and the list ignores the card's Preliminary and Final switch. Every saved figure takes its colour
  from `fuelReportTone`: a pale amber below EFOB, a pale green above it, and red with `BelowMinimumIcon` below MFOB. The
  modal focuses its field by passing a ref as `initialFocus`, because the app's default of `-1` takes focus back from
  `autoFocus`, and that blur shows the required error on opening. A tab index is no use there: the modal's close button
  only exists where `dismissible` is set.
- **Modals:** every modal takes its look and motion from the theme's modal slots, the `.modal-*` rules in
  `utilities.css` and `installModalEntrance`, so a modal needs no props for them. The header band is a sky for dawn,
  day, dusk or night at the departure airport of the tracked flight (`useModalSkyTimezone` in `useTrackedFlight`), or at
  the user's own time elsewhere; `data-sky` on the `Modal` pins one. A modal's title is one phrase in `ModalHeader` that
  says what it does, such as "Cancel flight", "Remove gate" or "Select departure runway", with no prefix: no object
  type, place or section in front of it. `ModalActions` marks the tray `data-tone="danger"` for a red confirm, which
  turns the band red with no sky, and `data-pending` while it waits, which runs a line along the band's foot. Cancel
  shows Esc only where `dismissible` is set. A routine confirm shows and takes ⌘↵ (Ctrl↵ off Apple devices); a red one
  never does. The panel grows out of the control pressed last (within 4 s) over 420 ms. This is the motion the design
  rules set for the whole product. When a modal leaves the DOM, an inert, `aria-hidden` copy of it (`.modal-ghost`)
  folds back into that control for about 380 ms, or fades where it stands when the control has gone; under reduced
  motion both only fade. A copy holds no map, because MapLibre drops its canvas before the copy is made, so a modal that
  held a canvas at the last press folds with its body covered from the first frame. The copy has no ids, roles, `for` or
  `name`. Role queries skip it, and Storybook's preview has Testing Library ignore it in text queries, because it can
  outlive its story. Storybook's `ThemeProvider` passes the app's modal props (`initialFocus: -1`, `dismissible`): the
  entrance focuses the panel itself, and floating-ui's own initial focus would otherwise land later, in the middle of a
  test's typing.
- **Floating panels:** the fix card and the Filters open and close through `useFloatingPanel` and `.floating-panel`.
  They grow from the point nearest what opened them and retreat to it (220 ms in, 150 ms out), and only fade under
  reduced motion. The panel stays mounted until its opacity transition ends, so a test that closes one has to wait for
  it to leave the DOM.
- **Oceanic crossing panel:** the levels the plan flies on its track (the altitudes of `oceanicFixes`) are marked in the
  track's own Levels row and on its row of the track message, through `FormattedFlightLevels`' `planned`. A mark keeps
  its row's levels in line with the rows around it and reads "360 plan" to screen readers. Levels the track doesn't
  publish are never added.
- **ETOPS diversion airports:** an airport that can't be loaded reads "Airport unavailable", muted, both in a point's
  Diverts to chips and in the suitability list.
- **ETOPS rings:** the sea within the threshold of an ETOPS airport is a lighter disc with a thin dashed edge named by its
  minutes (`60 min`), and the rule's limit is a strong line drawn only where the route crosses it (`ringArcs.calculation.ts`),
  named by its airport and minutes (`EINN 180 min`), because whole 180-minute circles covered the map and said nothing.
  The entry, equal-time, critical and exit points are diamonds. All of it is one blue, apart from the grey fixes and the
  indigo route: `etopsLineColor` and `etopsReachColor` in `chartColors.mapper.ts`.
- **Polar limit:** both renderers are built on Web Mercator, which ends at 85.05°. MapLibre clamps globe geometry
  beyond it onto that parallel, so a line that crosses the pole jumps onto a small circle around it, and a point
  beyond it lands on that circle. `GlobeMap` therefore splits every overlay before MapLibre sees it
  (`separatePolarShapes` in `app/shared/lib/globePolar.ts`): lines are cut at 85.05°, the southern runs and points stay
  in MapLibre, and the polar runs and points go to an SVG layer above the canvas and below the markers, drawn with the
  same paint (colour, width, opacity, dashes, caps; `["get", key]` colours are resolved per feature). The layer
  projects every point with `map.project` on each frame and hides what is on the far side of the globe. Polar points
  of the `clickableLayer` keep hover and click. This covers routes, tracks, the great circle, the flown path, rotation
  legs and ETOPS rings with no per-map code. The flat map draws ETOPS rings as geodesic paths from `etopsRings`,
  never `L.Circle`, which is a screen-space ellipse; on Mercator the polar part runs along the top edge of the map.
- **Globe camera:** the fit is spherical (centre of the points on the sphere, radius kept in front of the horizon); the
  globe never shrinks below about 85% of the map height and stops zooming in at 14.5. Insets can carry `left` and
  `right` as well as `top` and `bottom`. A target that changes while the camera is gliding glides again instead of
  jumping. `entryCamera` (`{ key, read }`) opens a map at another map's live camera, waits for the first `idle` (or
  1.5s after `load`), reads the camera again, calls `onReady` and then glides to the target, or, when the entry carries
  a `release` promise, once it resolves; a new key on a mounted map jumps to `read()` and glides to the target. The
  current flight hero's globe opens the Tracking map through it (`Dashboard/Tracking/Map/globeEntry.ts`):
  `openTrackingFromGlobe` leaves a one-shot entry carrying the flight, which `TrackFlightRoute` passes to
  `TrackedFlightProvider` as `initialFlight` and `TrackingMap` takes on mount, then runs its own `document.startViewTransition`
  whose update navigates with `flushSync` and waits up to 1s for `[data-tracking-map]`. Because the page starts from the
  dashboard's flight, the map is there on the first commit and painting stops for one render, not for the flight's
  requests; a click during the hero's replay or dive freezes it on that frame, and the map opens at the camera the click
  caught. While that seeded flight's first full load runs (`loading`), `FlightTrackingDashboard` leaves out the cards,
  the side menu readings, the records and every view without that map, which read loadsheets, delay or diversion, and the cards come down
  (`data-entering`) once it lands. Hovering or focusing the globe warms the globe-map chunk, MapLibre's worker pool
  (`prewarm`) and the basemap tiles at the zoom the map will open at (`prefetchBasemapTiles`; VersaTiles caches tiles for
  six hours, while its glyphs are `no-cache` and its sprites carry no cache headers, so prefetching those gains nothing).
  The hero globe's snapshot is scaled by the ratio of the two silhouettes (`silhouetteAtZoom`, `zoomShowingSilhouette`
  in `globeCamera.ts`) and held until the map's `onReady`; from 60% of the morph it fades and the glide is released
  together, so the globe flies on as it settles. `onCameraChange` reports the raw MapLibre camera on every move. The polar SVG layer skips lines with zero opacity, caches the polar split per source object, and redraws only when the camera has changed, because MapLibre fires `render` on every repaint.
- **Follow:** dragging or arrow-key panning turns Follow off and switches the Filters to Manual; scroll, pinch,
  double-click and key zooms keep following, and the chosen zoom sticks until the follow target changes. There is no
  timed return to the target. This holds on both renderers (`MapEventsHandler`, `GlobeMap`).
- **Runway markings:** threshold bars are drawn only once a bar is at least 2.5 device pixels wide; below that each
  threshold shows one band at the bars' average tone, which removes the moiré of sub-pixel stripes.
- **Flown path:** the flight page polls the live ADS-B server (`useTrackedFlightAdsb`, every 5 s by callsign) from check-in to taxi in, but only once the flight has a `flight.live-position-received` event (`shouldPollForAdsbData`): before the API has seen a position the feed has nothing for the callsign. The public flight page, the dashboard's live path and the Operations route map have no event stream, so they poll by status alone, taxi out to taxi in (`isInFlightStatus`). The same event decides whether the next-step panel offers automatic off-block, takeoff and arrival (`flightAutomation.calculation.ts`); takeoff and arrival also need the airport's boundary (a `shape` of 3 points or more), off-block doesn't. Otherwise the public flight page and flight history draw the path the API stored (`GET /api/v1/flight/:id/path`, open without sign-in unless tracking is disabled), because the live server keeps a track only until it next restarts. Each live answer is merged into the track the page already holds (`mergeTrack`, one point per `date`), never swapped in for it: the receiver restarts empty, and while it deploys the old and the new receiver answer in turn, each with its own memory. A new callsign starts an empty track.
- **FIR boundaries:** the In cruise and Oceanic map, flight history, the public flight page and the Operations route map draw FIRs
  when the Filters say so, flat and globe, through the same MapLibre layers (`firBoundaryOverlay`): the Leaflet maps add them to the
  vector basemap's style (`MapTileLayer withAirspace`), the globe to its overlay (`FlightGlobeMap withAirspace`). Other
  maps never draw them, whatever the stored setting. While FIRs show, the basemap's own labels are hidden
  (`composeGlobeStyle` with `labels: false`); our airport labels stay.
- **FIR labels:** below MapLibre zoom 4 each FIR shows its ICAO code at VATSpy's label point, large, regular weight and at 60% opacity; from zoom 4 the code (bold)
  and name (regular) run along the FIR's own outline on its inner side, Navigraph style, so a shared border carries
  both names. The labels follow their own copy of each outline (`fir-boundary-labels.geojson`), not the drawn lines:
  neighbouring VATSpy polygons often miss each other's vertices, and labelling the merged lines split them into pieces
  too short for a name. That copy is simplified (`tolerance` 10, three decimals), because MapLibre drops a line label
  that bends more than 45° and European borders wiggle more than a label is long, so between zoom 4 and 6 Europe shows
  only some names. The product owner chose the early switch over a later one that would fit them all.
- **FIR data:** `npm run generate:fir-boundaries` builds four files in `public/airspace/` from the newest
  [VATSpy Data Project](https://github.com/vatsimnetwork/vatspy-data-project) commit (`VATSPY_REF` pins one): the
  drawn lines plus code points, the label outlines, the parts beyond 85°, and `fir-names.json`, which maps a code to
  the name the map labels it with, for the fix card. The table also holds codes the map doesn't draw, because a flight
  plan can name them: nested areas, merged sectors under their FIR's name, and upper areas VATSpy lacks, such as EDUU,
  through the overrides. A code missing from it shows alone. VATSpy is VATSIM's ATC map, not an ICAO
  FIR list, so the generator keeps four-letter codes only (no sector splits or NAT/ADR/UKR/GUY/BAIRES), drops VATSIM
  overlays (`X…`, `…XX`, military and FIS-only areas such as EDXX and EGVV), and drops an area lying inside a larger one
  of the same state (TMAs and ACCs inside a real FIR, such as EGTL in EGTT); its label point must be strictly inside,
  which keeps areas that fill a notch (NFFJ in NFFF) or a hole. `bin/fir_boundary_overrides.json` holds ICAO names
  where VATSpy has a station name (RJJJ is "Tokyo" there) and merges sectors into their FIR (RJDG into RJJJ, the
  Australian sectors into YBBB and YMMM, the Chinese ACCs into ZBPE, ZGZU and the others); the generator warns when a
  listed member disappears. Each shared border is drawn once, edges shared inside a merged FIR are dropped, and the
  seams where VATSpy splits a FIR at the antimeridian are removed. Lines stop at 85.05°, so MapLibre never clamps one
  onto that parallel; the rest goes to the polar file, which `useFirPolarLines` loads for the globe and
  `separatePolarShapes` draws in the projected layer, so the boundaries meet at the pole. The main files are URL
  sources, so the style diff compares a URL rather than the GeoJSON on every overlay change; none is precached.
  `.github/workflows/fir-boundaries.yaml` reruns the generator every Thursday and opens a `chore(airspace): …` PR when
  VATSpy changed; its steps live in `.github/scripts/generate_fir_boundaries.sh` and `open_fir_boundaries_pr.sh`. A PR opened with `GITHUB_TOKEN` does not start the integrity checks; set a `FIR_BOUNDARIES_TOKEN`
  secret (contents and pull requests write) to have them run, or close and reopen the PR.
- **FIR style:** grey dash-dot lines, so they don't read as the basemap's evenly dashed state borders; lighter in dark
  mode. `composeGlobeStyle` drops symbol layers when the basemap has no glyphs (the offline style). The data is
  CC BY-SA 4.0: the Filters credit it under the FIRs tile, and `MapAttribution withAirspace` adds it while FIRs show.
- **Oceanic tracks:** the maps that draw FIRs also draw the oceanic tracks in force when the Filters say so (Airspace → NATs for the North Atlantic, PACOTS for the Pacific), flat and globe, through one MapLibre overlay (`oceanicTrackOverlay`) merged after the FIRs, so tracks stay below the flight's own lines. Both come from `GET /api/v1/oceanic-track`, which needs no sign-in, told apart by `system`. Each row is its own setting (`natDisplay`, `pacotsDisplay`; `migrate` carries the old `oceanicTrackDisplay` over to PACOTS), and `useOceanicTrackDisplays` turns them into one record per system. The overlay keeps the tracks whose row is on and puts that row's Yes or Dim on each feature as `emphasis`, which the layers read, so one set of layers serves both systems. `useOceanicTracks` fetches only while a row is on, shares one copy between maps, refetches every 15 minutes (the API caches for as long), and keeps the tracks whose validity covers now, checking again at the next start or end. Each track is a great circle through its placed fixes, amber westbound and teal eastbound (softer in dark mode), colours nothing else on the map uses; `OceanicTrackKey` names them under the row. The track's name (`E`, `11`) sits on the line in bold, upright, with a halo that masks the line. Direction arrows are our own points every 150 nm along the great circle (`trackArrows`), rotated to the local bearing, because MapLibre's line placement drops most of them at low zoom; every fourth shows at all zooms, every second from MapLibre zoom 3 and all from 4.5. Fix dots show from zoom 3 and fix names from 4.5, in grey, because tracks of both directions share fixes. The API leaves out a fix it could not place, so the line runs straight past it.

### Service Worker Updates

The service worker answers every navigation with its precached `index.html` until a new version activates, which
happens when every tab is closed, when a hidden tab applies the waiting update, or from the installed app's update
notice (`app/shared/pwa/UpdatePrompt.tsx`, `UpdateNotice`: a card centred at the bottom with What's new, which opens
the website changelog, and Reload). After a deploy the old shell still points at the previous build's hashed
chunks. The precache holds only the shell, the CSS and a few static files; JS chunks are cached as they are first
loaded (`app-chunks`, kept 30 days), so the old shell needs the server for every chunk it hasn't loaded under this
worker. A deploy replaces the whole GitHub Pages site, so the release keeps the chunks of recent builds on it (see
"Previous builds' chunks" below). When a chunk is missing anyway, two things go wrong. A shell whose boot chunks
(`root-*`, `manifest-*`, `entry.client-*`) fail never reaches React Router: nothing reloads it, and the page stays
the background colour and nothing else. A route module that fails to import makes React Router call
`window.location.reload()` with no guard; the stale shell is served again, and the page reloads forever. Chrome also
keeps postponing the update check while the page navigates, so the new version never gets to wait, let alone activate.

`public/sw-recovery.js` gets out of both. It is a classic script in the head of `root.tsx`, precached with the shell. It
listens, in the capture phase, for a script or stylesheet under `/assets/` that fails to load, and when a worker
controls the page and the file answers 404, it unregisters the worker and reloads from the network, which serves the
current build; the app registers the new worker again. The 404 check keeps it from dropping the worker while offline. It
also counts boots in `sessionStorage` and does the same on the fourth boot within 10 seconds, because a route module's
dynamic import fails without an element to listen on. Never remove it, and keep it in the precache `globPatterns`. It
cannot rescue a browser whose cached shell predates the script; closing every MyPreflight tab does.

**Previous builds' chunks.** Before the upload, `release.yaml` runs `bin/keep_previous_chunks.mjs`, which reads
`chunk-history.json` from the live site (every JS and CSS file a deploy shipped, with when it last shipped), downloads
the ones shipped in the last 30 days that this build doesn't have into `build/client/assets`, and writes the history
anew. A shell held by the worker or by the browser's HTTP cache (Pages answers everything with `max-age=600`), and a
tab left open across a deploy, then find their chunks and keep working until the update notice moves them on. It runs
after `npm run build`, so Workbox's `**/*.css` glob never precaches an old stylesheet. With no history on the live site
it starts from the chunks the live `index.html` and React Router manifest name. It fails the deploy when the live site
answers anything but the file or a 404, so a history is never dropped silently. The 30 days match `app-chunks`; a
shell older than that is the recovery script's job. Each deploy adds about 1 MB, so the site carries roughly 60 MB of
old chunks against the 1 GB Pages limit.

A stale shell also lacks every route added since it was cached, so a link to a new page, such as the Transponder's
`/activate`, lands on the 404 page; a reload doesn't help, because the old worker keeps serving the old shell. The 404
page (`NotFoundError` in `root.tsx`) therefore shows the splash while `useReloadIntoNewerBuild`
(`app/shared/pwa/useReloadIntoNewerBuild.ts`) looks for a newer worker, waiting or fetched with
`registration.update()`. If it finds one, it sends it `SKIP_WAITING` and reloads once it takes control, so the link
opens on the current build. When the browser already has the current build, or isn't under a service worker, it shows
the 404 after the check, about half a second, or after five seconds at most. Like `sw-recovery.js`, it can't help a
browser whose cached shell predates it.

### PWA Launch Assets

`npm run generate:pwa-assets` regenerates `public/icons/` and the 88 iOS startup images in `public/splash/`. Do not edit
those PNGs by hand.

The generated splash is a pixel copy of `app/routes/common/Splash.tsx` — same `gray-50` / `gray-950` field, same mark,
same `my`/`preflight` wordmark at the same `md:` breakpoint sizes — so the OS splash, the in-app splash and the first
paint are the same picture and the launch shows no flash or jump. Change `Splash.tsx` and you must rerun the generator.
`background_color` in `site.webmanifest` is the same `gray-50`, and the icons carry it as their own background, which is
what keeps Android's generated splash (background colour + icon + app name) free of a visible icon tile.

Device coverage lives in `app/shared/pwa/appleSplashDevices.json`, read by both the generator and
`appleSplashScreens.ts`, which turns each entry into four `apple-touch-startup-image` links (portrait/landscape ×
light/dark). iOS needs an exact `device-width`/`device-height`/`-webkit-device-pixel-ratio` match or it shows no splash
at all, so a new device means a new entry plus a regeneration. The images are deliberately left out of the service
worker precache — 2.5 MB against a 233 KB shell — so a cold offline launch may briefly show none.

Rendering needs `chrome-headless-shell`, not full Chrome: Chrome's headless mode clamps narrow windows to a minimum
width, which silently shifts the artwork off centre. The script finds the binary in `~/.cache/puppeteer`, honours
`CHROME_HEADLESS_SHELL`, and otherwise prints the `npx @puppeteer/browsers install` command. It also fetches the Noto
Sans latin faces from Google Fonts and inlines them, so the wordmark is the real brand font rather than a fallback.

## Environment Variables

The `.env` file has production defaults. Create `.env.local` for local dev:

```env
VITE_NODE_ENV=development
VITE_FLIGHT_TRACKER_API_HOST=http://localhost
VITE_DISCORD_INVITATION_HASH=your-hash
VITE_DISCORD_CLIENT_ID=your-discord-client-id
VITE_GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
```

`VITE_FLIGHT_TRACKER_API_HOST` is read through `app/shared/lib/getMyPreflightApiHost.ts`, which throws when it is missing. The app never calls the ADS-B receiver: every live track comes through the API (`GET flight/:id/live-path`), which hides a hidden flight's track from visitors. `VITE_NODE_ENV` drives `isProduction` / `isDebug` in `useAppEnvironment()`. Note that `.env` itself does not list `VITE_DISCORD_CLIENT_ID`, so a plain `cp .env .env.local` will not give you Discord sign-in.

`import.meta.env.PACKAGE_VERSION` is injected by Vite config from `package.json`.

Every map draws the VersaTiles **Positrino** basemap (Positrino Dark in dark mode) through MapLibre GL: the globe on its
own MapLibre map, every Leaflet map through `@maplibre/maplibre-gl-leaflet` inside `MapTileLayer`. The styles come from
`@versatiles/style` with English labels and `tiles.versatiles.org` as their base, loaded by
`app/shared/lib/versatilesBasemap.ts`. The light style draws its place names in gray-400 (`colors.label` in the
generator), quieter than our route and airport labels. The two styles are prebuilt by `npm run generate:basemap-styles` into
`public/map-styles/` (rerun it after upgrading `@versatiles/style`) and precached by the service worker. The vector data stops at zoom 14, so above it the apron basemap is the zoom-14
data drawn larger; the product owner accepted that for one theme across the flat and globe views, and the app's own
runways, terminals, gates and stands carry the apron detail. Every map with a basemap credits OpenStreetMap, VersaTiles
and ESA WorldCover through `MapAttribution`.

The Leaflet basemap layer calls MapLibre's `redraw()` on every camera sync (`moveend`). Without it the canvas showed the
previous view at the wrong scale for one frame at the end of each zoom step and on every pan update.

`@maplibre/maplibre-gl-leaflet` (0.1.4) finishes a resize or a zoom step in the next frame without checking that the map
is still open, so a map closed in between threw `Cannot read properties of null (reading 'getZoom')`. `BasemapLayer` in
`leafletVectorBasemap.ts` replaces that step (`_transitionEnd`) with the same one behind a check. Compare it with the
plugin's own when upgrading, and drop it once the plugin checks for itself.

`VITE_CARTO_API_KEY` is optional and only matters for the fallback: when the VersaTiles style cannot be built,
`MapTileLayer` shows CARTO's raster tiles and appends the key to their URLs as `?key=`. Without it CARTO still serves
tiles but stamps each one with an "API key required" watermark. It is read through `app/shared/lib/getCartoApiKey.ts`,
which returns `null` when it is unset or blank. It is a public value baked into the bundle, so it lives in GitHub Actions
`vars` alongside the client IDs, not in `secrets`.

`VITE_GOOGLE_CLIENT_ID` is optional and enables Google sign-in. It must be the same OAuth 2.0 Web client ID as the API's `GOOGLE_CLIENT_ID`, because the API verifies the ID token's `audience` against its own value; a mismatch surfaces as `Google token is not valid.` Leave it unset and every Google surface disappears — the sign-in screen and `/me/account` render without any Google reference and nothing is requested from `accounts.google.com`. The app's origin must be registered as an authorized JavaScript origin on the Google client — `https://app.mypreflight.io` for production, plus `http://localhost:5173` for local dev. Google Identity Services is injected only by the screens that render its button (`app/features/auth/infra/googleIdentity.ts`), never from `root.tsx` and never precached: other pages, the public map included, make no request to Google, and a stale cached client is worse than none. There is no CSP today; one added later needs `https://accounts.google.com` in `script-src` and `frame-src`, or the button disappears silently.

`VITE_DISCORD_CLIENT_ID` is optional and enables Discord sign-in and Discord account linking. It is the Discord application's client ID, whose secret lives only on the API — the browser never exchanges the authorization code itself. Leave it unset and every Discord identity surface disappears; `VITE_DISCORD_INVITATION_HASH` is separate and keeps working, because the community invite needs no client. `<origin>/auth/discord/callback` must be registered as a redirect URI on the Discord application for every origin the app runs on, exact match included (`https://app.mypreflight.io/auth/discord/callback` for production, `http://localhost:5173/auth/discord/callback` for local dev), and the bot needs the Create Invite permission in the server for the opt-in server join to succeed.

Connecting Discord with "Add me to the MyPreflight server" on asks for `identify guilds.join` and adds `prompt=consent` (`buildDiscordAuthorizeUrl`, `app/features/auth/model/mapper/discordAuthorization.mapper.ts`); sign-in and a plain link ask for `identify` alone and skip the prompt. Keep the prompt: without it Discord silently reuses an earlier identify-only grant, the code arrives without `guilds.join`, the API refuses the link ("Joining the server was not authorized.") and nothing is connected. The join can only happen during the link, because the API keeps no Discord token; a connected pilot who isn't in the server gets only the community invite (`VITE_DISCORD_INVITATION_HASH`).

Discord OAuth is a full-page redirect, unlike Google's in-page identity token, so the callback route only behaves like production in a built app. Deep links reach the router through `public/404.html` plus `public/ghspa.js`, which turn `/auth/discord/callback?code=…&state=…` into `/?/auth/discord/callback&code=…~and~state=…` and reverse it before routing. Testing a built app under GitHub Pages semantics showed this rewrite handles the callback whether or not the service worker is active — `navigateFallback` did not intercept navigations — so the rewrite is the path that must keep working, and it does not exist in `npm run dev`.

## Local Development Notes

- The dev server mounts every route twice (React Router SPA + Vite, no StrictMode), so each API call fires about twice. Production does not — verify network volume against a build, not `npm run dev`.
- The service worker and the GitHub Pages deep-link rewrite do not exist in dev. Anything touching them needs `npm run build` plus a static server on port 5173, which keeps the API's CORS origin valid.
- Postcard art: the API stores `imageUrl` absolute, at a host only its Docker network resolves. In dev `postcardArtUrl` cuts it to its `/mypreflight-files/…` path and Vite proxies that path to `http://localhost:1089`; a production build leaves the URL alone.

## CI/CD

- **PR** (`integrity.yaml`): install → lint → typecheck → build → Storybook build → Playwright Chromium → story tests. It does not pass `VITE_DISCORD_CLIENT_ID`, so Discord surfaces are absent from PR builds; `release.yaml` does pass it.
- **Push to main** (`release.yaml`): build → keep the previous builds' chunks (`bin/keep_previous_chunks.mjs`, see "Service Worker Updates") → git tag from `package.json` version → GitHub release → deploy to GitHub Pages (`./build/client`)
- Versions: title every PR as a [Conventional Commit](https://www.conventionalcommits.org/en/v1.0.0/) (`feat: …`, `fix(scope): …`, `feat!: …`) and never edit `version` in `package.json`. The `version` check sets it on the PR from `main` and the title: `feat` raises the minor version, a `!` before the colon the major version, and every other type (`build`, `chore`, `ci`, `docs`, `fix`, `perf`, `refactor`, `revert`, `style`, `test`) the patch version. Any other title fails the check. It commits to the PR branch, and after each merge to `main` the `update-pull-requests` workflow merges `main` into every open PR, so pull before you push. PRs are squashed under their title.

### Deployment Domain

The app is served from **`https://app.mypreflight.io`**, not the apex. Nothing in the bundle hardcodes it: every internal
link is router-relative, and the two places that need an absolute URL — the Discord `redirect_uri`
(`app/features/auth/model/mapper/discordAuthorization.mapper.ts`) and the map share links — derive it from `window.location.origin`. A
domain move therefore needs no code change, only the four registrations below.

`release.yaml` uploads `./build/client` through `actions/deploy-pages`, so the custom domain lives in the repository's
Settings → Pages, not in a `CNAME` file — there is none in `public/`, and adding one has no effect on an Actions-published
site. Because a Pages site carries exactly one custom domain (apex and `www` being the only automatic pairing), the apex
is no longer served by this repository and needs its own host.

Four things are keyed to the origin and live outside this repo. All four must name `https://app.mypreflight.io` or the
app breaks in ways the build cannot catch:

1. DNS — a `CNAME` record for `app` pointing at the Pages host, and the domain set in Settings → Pages.
2. API CORS — the allowed-origin list in [mypreflight/api](https://github.com/mypreflight/api). Every
   request fails without it.
3. Discord — the redirect URI, exact match.
4. Google — the authorized JavaScript origin.

Three things do not survive the move, because the browser scopes them per origin: the bearer tokens in `localStorage`
(`at`, `rt`, `at_exp`), so every user signs in again; the installed PWA, whose manifest `id` is `/` on the old origin, so
existing installs stay bound there and must be reinstalled; and the service worker, which keeps serving its cached shell
from `navigateFallback` to anyone who visited the apex. Whatever takes over the apex should unregister that worker
before redirecting, or those clients keep running the old app offline.

## Design Context

Strategic design context lives in `PRODUCT.md` (root) — read it before design work. Register is **product**, platform **web**. Guiding principles: trust the numbers (exact, unit-labeled figures with visible derivation), earned familiarity over novelty, density with legibility, role-appropriate surfaces, procedural realism not theater. Accessibility bar is WCAG 2.1 AA across both light and dark themes. Visual system is documented in `DESIGN.md`, component inventory in `docs/DESIGN_SYSTEM.md`. The impeccable design skill reads both.
