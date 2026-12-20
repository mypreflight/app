---
version: 1
slug: "app-routes-public-mapindexroute-tsx"
primary_target: "app/routes/public/MapIndexRoute.tsx"
related_targets: ["app/features/live-map/components/LiveMapStage.tsx"]
---

# Live map

Scope: `/map`, the public live map of every Public flight and every airport MyPreflight holds. `/map/:id` stays the single-flight page and is not part of this surface. Mode: Operate.

Audience and job: anyone, signed in or not, looking at who is flying on MyPreflight right now: pilots checking a friend's flight, visitors from Discord, the pilot themselves before opening their own flight. First what is flying and where, then one flight's identity and figures, then the way into that flight's page. A visitor with a flight ID shared by link still gets there from the search.

Constraints: the panel must hold from five flights to thousands (a simulated day is 2,431); positions arrive every 10 seconds and the receiver can stop answering; a failed read is never shown as an empty sky. Flights only (Public tracking); link-only and hidden flights never appear. Airports load once from `GET airport/marker`, without their outlines; an airport's outline is read only once zoomed in on it (zoom 8, at most 24 in view), and its runways, terminals, gates and stands only when a visitor asks for them. While nobody flies, the panel lists the latest arrivals instead of an empty list. The feed carries only what a row and a label draw; the picked flight's aircraft type, airline logo and track load when it is picked, so its card must read well before they arrive and when they can't.

## Direction contract

THESIS: A departures board laid over the world, not a flight-tracker clone. It refuses dense red-yellow aircraft swarms, data tables, and popups that hide the map.

OWN-WORLD: MyPreflight's existing system unchanged: the VersaTiles grey globe, Paper panels with Hairline edges, Roboto Mono figures, airline tail fins from `app/assets/operator/transparent/`, aircraft type drawings from `app/assets/aircraft/`, one Signal Indigo for the selected flight and airport only.

STORY: The visitor sees every flight in view grouped by phase, picks one from the list or the map, and its card pins at the top of the panel with live figures at once, then the aircraft drawing and the track it has flown so far, while the map keeps moving; an airport click shows a compact card with its local time and live traffic above its point, and on request draws its runways, terminals, gates and stands, framing the airport under the card.

FIRST VIEWPORT: Full-bleed map. Left: one panel with the wordmark, the search, the live and in-view counts, then the phase list (60 or fewer in view) or the summary (above 80: phase counts, busiest airports in view, airlines in view by fin). Map: grey aircraft glyphs turned to track, ICAO-coded airport points clustered to zoom 7, labels with fin, flight number and registration for each flight in view in list mode. Bottom right: Globe | Mercator switch (the owner's order and name, Globe first on this page) and zoom buttons. Top right: theme, Discord, GitHub. Phone: the panel is a bottom sheet over the map.

FORM: "A · Phase board" with the scale revision (detail by flights in view, 60/80 dead band, pinned selection), chosen by the user on the design canvas https://claude.ai/artifact/6EiN2KDEEXPkyHqLfioDGt on 2026-12-18 and 2026-12-19. The build is code-led; the canvas boards are the reference, not a pixel comp. seed: none (pinned). The owner picked "A · Phase board" from the canvas options, then approved the scale revision ("yes, build it with pinned selection and 60/80"); the world is the existing system.

Signature: the pinned flight card, with the airline fin, the route in city names and the aircraft type drawing above its live figures.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review and its verdict
