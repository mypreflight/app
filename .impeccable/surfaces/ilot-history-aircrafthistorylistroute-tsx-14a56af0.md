---
version: 1
slug: "ilot-history-aircrafthistorylistroute-tsx-14a56af0"
primary_target: "app/routes/pilot/history/AircraftHistoryListRoute.tsx"
related_targets: ["app/routes/pilot/history/AircraftHistoryDetailsRoute.tsx"]
---

# Aircraft history

Scope: `/aircraft-history` (every airframe the cabin crew member captained) and `/aircraft-history/:id` (one airframe). Mode: Operate.

Audience and job: Cabin crew looking back over the airframes they have flown, and looking one up before flying it again: how often and how long they flew it, where, when last, and where it is now (airframe continuity: it may have been moved since they left it). From the list, one airframe opens its page.

Proof: real figures only: the flights they captained in it (recorded at check-in), block time from the closed ones, first and last off-block, the airports flown, the aircraft's last airport and the airport where their last flight with it came on block (the diversion airport when diverted).

Constraints: one entry per airframe (user decision, 2026-12-19), with flights and block time, first and last flown, routes flown, and where it is now. The list reads one answer (`GET user/me/aircraft-history`); the old per-flight `GET user/me/aircraft` stays for older app builds. States: a type with no art, an unconfirmed aircraft, no last airport, a flight still in progress, a home-base tail with many flights, empty history, load failure (never an empty state), a filter with no match.

## Direction contract

THESIS: The airframes stand on the ramp by airline, side by side, like a spotter's fleet log; it refuses the table with a row per flight that repeats a tail for every leg.

OWN-WORLD: MyPreflight unchanged: the day sky band with its cloud rule and small indigo plane, tinted cards with 16px corners and a Hairline edge and no shadow, the aircraft art standing in an Indigo 100 plate and rising out of its top edge, registrations, codes, dates and figures in Roboto Mono, figure labels in sentence case, airline fins, one Signal Indigo for the pressed chip and links.

STORY: The cabin crew member sees how many airframes, types and airlines they have flown and for how long, finds a tail by registration, type or airline, reads each airframe's flights, block time, last flight, routes and whether it is still where they left it, and opens one to see every flight with it, its legs on the globe, its specification and hold.

FIRST VIEWPORT: Top of the content panel: a sky band about 160px tall with "The aircraft you’ve flown" at 30px (the top bar already reads "Aircraft history"), one line of copy and four figures at 24px (airframes, types, airlines, block time); at its right the search and the airline chips. On a phone the band's heading and copy are hidden (the heading stays for screen readers) and the four figures sit in one row at 18px, so the first card shows. Below, one section per airline (fin, name, totals at the right in Data type), each a wrapping grid of airframe cards about 16rem wide: plate with art, registration at 24px, type, livery, routes, then figures two by two (flights and block time; first and last flown, one "Flown" day when they are the same day, or "Not yet off block"), and a footer naming where it is now and whether it was moved since. The whole card opens the airframe.

FORM: The line-up, dealt lead, fourth of my ordered list. seed:1f9725f4142d1881

Signature: the line-up itself, every airframe drawn standing in its plate at one size and one ground line, so a row reads as a fleet parked side by side (each type's art is cropped by how far its image runs below the wheels, so every type's wheels meet the line); on the airframe page the aircraft stands on the sky band's cloud rule. It does not rise out of the band's top edge: a long, low type would have to shrink to do it.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
