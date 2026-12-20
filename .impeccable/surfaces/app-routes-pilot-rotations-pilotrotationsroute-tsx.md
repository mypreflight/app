---
version: 1
slug: "app-routes-pilot-rotations-pilotrotationsroute-tsx"
primary_target: "app/routes/pilot/rotations/PilotRotationsRoute.tsx"
related_targets: ["app/routes/pilot/rotations/PilotRotationDetailsRoute.tsx"]
---

# Rotations (cabin crew)

Scope: `/rotations` (list) and `/rotations/:rotationId` (one rotation), cabin crew only. Operations' rotation pages keep their look. Mode: Operate.

Audience and job: the cabin crew member assigned rotations. On the list, first where they are in the rotation in progress and when its next leg goes, then the record of rotations flown. On one rotation, the whole trip timed against the schedule, each leg's actual against sched, and where it flew.

Proof: real figures only. A flown leg takes its actual off- and on-block and its recorded path from `GET user/me/flight-history` (joined on the leg's flight id); the flight in progress takes its timesheet from the current flight; anything else is the schedule the rotation stores, marked Sched. No API change.

Constraints: rotations are short (2 legs in every seeded and real case seen) but may run to many legs over several days; a flown leg may be missing from history (not captained, or no path), so it falls back to the schedule and says so; cancelled legs and cancelled rotations stay readable; nothing active is a normal state (the user's own account today).

Decisions (user, 2026-12-19): active rotation leads, the rest as a record; flown legs show actuals and the flown path; cabin crew pages only. Round one locked Duty timeline for the list; round two locked "Timeline hero, legs and globe below" for one rotation.

## Direction contract

THESIS: A rotation is time: each leg a block bar on a UTC axis, the schedule as an outline with what was flown laid over it, the ground time at each station between. It refuses the card-with-badge list and the numbered leg checklist.

OWN-WORLD: MyPreflight unchanged: Canvas panel, tinted and Paper cards with Hairline edges, Roboto Mono codes and figures, Signal Indigo for flown bars and the one filled action, Indigo 300 outlines for the schedule, gray ground pills, airline fins, the real grey globe with flown paths in the history style.

STORY: The pilot sees the rotation in progress on its timeline with a now line, reads when the next leg goes and opens it; scans finished rotations as rows of bars with their totals; opens one and reads every leg against the schedule, the turnarounds and the route, hovering a leg to light it everywhere.

FIRST VIEWPORT: List: the active rotation's tinted card at full width (name with fin and status, figures at the right, the timeline across its days with flown, flying and planned bars, ground pills and a now line, "Open <flight>" the one filled button, the card opening the rotation); below, "Completed" with count and total block, one tinted card whose rows sit in a tile: fin, name and dates, the rotation's bars on its own span with station codes, block at the right. Detail: tinted header card (name, badge, fin, operator and the route in words, four figures, the timeline across both days with day marks); below, the Legs and Route tinted cards side by side (title in the header row, no band): legs (actual over sched OUT, IN, block, early or late) with ground rows between, in a tile; the globe in a tile.

Signature: one leg lit everywhere: hovering or focusing a bar, a leg or a path lights that leg in the timeline, the leg list and the globe. Motion: the timeline draws in from the left the first time it is seen, bars growing as the sweep reaches them (the Your activity pen); reduced motion starts finished.

FORM: Duty timeline, third of my ordered list (dealt), with the one-rotation page from round two. seed:8a6698a4444c6808

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
