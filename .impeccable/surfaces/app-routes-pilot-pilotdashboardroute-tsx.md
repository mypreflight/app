---
version: 1
slug: "app-routes-pilot-pilotdashboardroute-tsx"
primary_target: "app/routes/pilot/PilotDashboardRoute.tsx"
related_targets: ["app/features/flight/components/Dashboard/Main/Hero/CurrentFlightHero.tsx"]
---

# Pilot dashboard: Current flight hero

**Scope:** the top band of the cabin crew dashboard while a flight is current (`CurrentFlightHero`), replacing the plain Current flight card. Extends the established dashboard; the Current location hero stays as it is.
**Mode:** Operate.
**Audience and job:** the cabin crew working this flight, glancing between steps: where the flight stands, what time matters next, and the way into the flight.
**Proof:** real figures only: the timesheet's reference time, great-circle and flown distance, block time against schedule, the lifecycle with its times, the live ADS-B position.
**Constraints:** no guessed position (no plane while airborne without a position); globe optional (the card keeps everything if MapLibre cannot draw); reduced motion starts at rest; WCAG AA on every sky.
**Decisions (user, 2026-12-17):** in the air the globe rests on the whole route, flown part solid, the rest dashed, the aircraft at its live position on its track, and opening the page draws the route up to the aircraft. The text side keeps everything the old card showed, with the lifecycle stages named. The flight number is the headline, with the airline's fin, and the airports come below it. Clicking the globe opens the flight's tracking map, the globe growing into it with no pause before it moves.

## Direction contract

THESIS: The flight in progress is a place on the Earth, not a row in a strip: the same sky band and rising globe as Current location, now carrying the route and the aircraft on it. It refuses the category default of a map strip above a table of figures.

OWN-WORLD: The Current location hero's world unchanged: the sky band for the time of day, a 16px card with an Indigo 300 edge, Data type figures over sentence-case captions parted by 1px rules, clouds drifting on the footer rule, the MapLibre globe with Signal Indigo route, white-cored endpoints and the plane, mono code chips.

STORY: The crew sees which flight, from where to where, the next block time and how far along it is; reads the phase, its countdown and the named stages; then presses Manage to open the flight, or the globe to open its tracking map. The globe grows into the tracking map and flies on to the flight without stopping; the rest of the card does not open anything.

FIRST VIEWPORT: Left, "Current flight" with the registration; the fin and the flight number in Data type at 72px (48px under 480px of card width); the route in words and the airports below; three or four 24px figures; then over a rule the phase, the named lifecycle track and "Next step" with Manage at the right end. Right, the globe rises out of the card, frames the whole route and draws the flown line to the aircraft.

FORM: Extension of the Current location hero's composition; seed: none (pinned) "build the current flight globe hero".

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
