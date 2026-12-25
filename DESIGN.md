---
name: MyPreflight
description: Operations and cockpit tooling for a virtual airline — precise, dependable, document-grade.
colors:
  signal-indigo: "#5850ec"
  signal-indigo-deep: "#5145cd"
  signal-indigo-mark: "#6875f5"
  signal-indigo-light: "#8da2fb"
  signal-indigo-wash: "#e5edff"
  signal-indigo-tint: "#f0f5ff"
  ink-strong: "#111827"
  ink: "#374151"
  muted: "#6b7280"
  hairline: "#e5e7eb"
  paper: "#ffffff"
  paper-band: "#f9fafb"
  canvas: "#f3f4f6"
  night-canvas: "#030712"
  night-paper: "#111827"
  night-band: "#1f2937"
  night-muted: "#9ca3af"
  success: "#046c4e"
  success-wash: "#def7ec"
  warning: "#bb4d00"
  warning-wash: "#fef3c6"
  info: "#0069a8"
  info-wash: "#dff2fe"
  danger: "#c81e1e"
  danger-wash: "#fde8e8"
  danger-stroke: "#e02424"
  discord: "#5865f2"
  discord-light: "#949cf7"
  night-depth-tint: "#1e1b4b"
  night-plate: "#362f78"
typography:
  display:
    fontFamily: "Noto Sans, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 700
    lineHeight: 1.2
  headline:
    fontFamily: "Noto Sans, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.4
  title:
    fontFamily: "Noto Sans, sans-serif"
    fontSize: "1rem"
    fontWeight: 700
    lineHeight: 1.5
  body:
    fontFamily: "Noto Sans, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.43
  caption:
    fontFamily: "Noto Sans, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.33
  label:
    fontFamily: "Noto Sans, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 700
    lineHeight: 1.5
    letterSpacing: "0.08em"
  figure-label:
    fontFamily: "Noto Sans, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.33
  data:
    fontFamily: "Roboto Mono, monospace"
    fontSize: "1rem"
    fontWeight: 700
    lineHeight: 1.5
    fontFeature: "\"tnum\""
  data-display:
    fontFamily: "Roboto Mono, monospace"
    fontSize: "1.875rem"
    fontWeight: 700
    lineHeight: 1
    fontFeature: "\"tnum\""
rounded:
  sm: "4px"
  lg: "8px"
  xl: "12px"
  2xl: "16px"
  full: "9999px"
spacing:
  xs: "6px"
  sm: "12px"
  md: "16px"
  lg: "24px"
components:
  button-primary:
    backgroundColor: "{colors.signal-indigo}"
    textColor: "{colors.paper}"
    rounded: "{rounded.lg}"
    padding: "0 20px"
    height: "40px"
  button-primary-hover:
    backgroundColor: "{colors.signal-indigo-deep}"
    textColor: "{colors.paper}"
  button-alternative:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "0 20px"
    height: "40px"
  button-alternative-hover:
    backgroundColor: "{colors.signal-indigo-tint}"
    textColor: "{colors.signal-indigo-deep}"
  button-subtle:
    backgroundColor: "transparent"
    textColor: "{colors.signal-indigo}"
    rounded: "{rounded.lg}"
    padding: "0 20px"
    height: "40px"
  button-subtle-hover:
    backgroundColor: "{colors.signal-indigo-tint}"
    textColor: "{colors.signal-indigo-deep}"
  badge-status:
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "2px 10px"
  card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.2xl}"
    padding: "10px 12px"
  card-header:
    backgroundColor: "{colors.paper-band}"
    textColor: "{colors.muted}"
    typography: "{typography.label}"
    padding: "5px 12px 4px"
  input-field:
    backgroundColor: "{colors.paper-band}"
    textColor: "{colors.ink-strong}"
    rounded: "{rounded.lg}"
    padding: "10px"
  nav-item-active:
    backgroundColor: "{colors.signal-indigo-wash}"
    textColor: "{colors.signal-indigo}"
    rounded: "{rounded.xl}"
    padding: "8px 12px"
  card-tinted:
    backgroundColor: "{colors.signal-indigo-tint}"
    textColor: "{colors.ink}"
    rounded: "{rounded.2xl}"
    padding: "14px 16px"
  tile-on-tint:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
    padding: "12px"
  avatar-flight-deck:
    backgroundColor: "{colors.signal-indigo-wash}"
    textColor: "{colors.signal-indigo-deep}"
    rounded: "{rounded.full}"
    size: "40px"
  avatar-cabin:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    size: "40px"
  side-panel:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    width: "26rem"
---

# Design System: MyPreflight

## Overview

**Creative North Star: "The Flight Plan"**

MyPreflight is dispatch and cockpit tooling for people who run a virtual airline for the realism of it. The interface
reads like the paperwork of a real operation — a flight plan, a loadsheet, a fuel log: exact figures, labelled units,
visible subtotals, nothing decorative between the reader and the number. The document *is* the interface, and its
authority comes from being correct and legible under density, not from chrome.

The system is precise, calm and document-grade. One indigo carries action and the current selection; everything else is
a disciplined, faintly cool gray scale that lets tabular data — fuel in tonnes, times in `z`, IATA and ICAO codes — be
the loudest thing on the screen. Panels are flat paper on a gray canvas, separated by hairlines and tonal steps. Only
things that float above the page lift off it.

It rejects the flashy gamer and sci-fi HUD: no neon, no glows, no aggressive dark-mode theatrics, no fake-cockpit
skeuomorphism. Realism is earned through correct workflow and terminology, never simulated with visual gimmicks.

**Rolling out: tinted cards.** The cards are gaining a second register, starting with the Crew card on the Preflight
briefing. A tinted card keeps everything above (exact figures, micro-caps, one indigo signal, no shadows) and adds depth
and a human touch: a whisper of indigo across its surface, people drawn as faces, a small flat illustration where there
is room, and a side panel that holds the full list behind the glance. Every card moves to it as it is reworked. Until
then flat and tinted cards sit side by side, but one card never mixes the two. The rules are under Tinted Cards, Faces,
Illustrations and Side Panels in Components, and Rollout records which cards have moved.

**Key Characteristics:**
- Document-grade: figures are the product — exact, unit-labelled, with the derivation shown.
- One signal colour: indigo means "act here" or "this is current", and nothing else.
- Flat paper on canvas: hairlines and tonal steps separate surfaces; overlays alone carry shadow.
- Dense but legible: built for scanning many values at once.
- Dual-theme: light and dark ship together and both hold WCAG 2.1 AA.
- Depth by tint, not shadow: tinted cards carry a faint indigo gradient and translucent tiles, and stay flat.
- People as faces: initials, a portrait for the one in charge, overlapping stacks for the rest.

## Colors

A near-monochrome Ink and Paper scale with a single Signal Indigo and a conventional semantic quartet. The values are
Flowbite's palette, which replaces Tailwind's gray, indigo, green, red and blue scales; amber, sky and `gray-950` remain
Tailwind v4 colours.

### Primary
- **Signal Indigo** (`indigo-600`): fills the one primary action on a view, colours links, the active tab and its
  underline, and subtle buttons. White on it holds 5.56:1.
- **Signal Indigo Deep** (`indigo-700`): hover and pressed state of primary fills, hover text of secondary buttons, and
  indigo badge text.
- **Signal Indigo Mark** (`indigo-500`): the logo mark, the wordmark, progress fills, selection dots and the active
  rotation leg. Never put body text on it or white text over it — white on it is only 3.85:1.
- **Signal Indigo Light** (`indigo-400`): indigo text in dark mode.
- **Signal Indigo Wash** (`indigo-100`) and **Signal Indigo Tint** (`indigo-50`): the active sidebar item and indigo
  badge fill, and the quiet hover fill behind secondary actions.

### Neutral
- **Ink Strong** (`gray-900`): headings, flight numbers, airport codes and every headline figure.
- **Ink** (`gray-700`): values, secondary emphasis and the text of neutral buttons.
- **Muted** (`gray-500`): labels, units, captions and city lines. 4.83:1 on Paper and 4.63:1 on Paper Band; never go
  lighter for text.
- **Hairline** (`gray-200`): panel edges and dividers in light mode.
- **Paper** (`#ffffff`): cards, table rows and modals in light mode.
- **Paper Band** (`gray-50`): card header bands, empty-state wells and input fills.
- **Canvas** (`gray-100`): the app background behind the cards in light mode — the content panel from 768px, the whole
  screen below it.
- **Night Canvas** (`gray-950`), **Night Paper** (`gray-900`), **Night Band** (`gray-800`): the dark-mode canvas, card
  surface and app frame, and card header band and edge. **Night Muted** (`gray-400`) is muted text in dark mode, 6.99:1 on Night
  Paper.

### Semantic
- **Success** (`green-700` on `green-100`), **Warning** (`amber-700` on `amber-100`), **Info** (`sky-700` on `sky-100`),
  **Danger** (`red-700` on `red-100`): status badges, delay badges, limit warnings and emergencies, each above 4.5:1. Dark
  mode uses the `900/40` tint with `300`/`400` text. **Danger Stroke** (`red-600`) is the error border on fields.

### Depth
- **Depth Tint** (`indigo-50`, the same value as Signal Indigo Tint): the far end of a tinted card's gradient, at 70%,
  and of its side panel's wash, at 50%.
- **Night Depth Tint** (`indigo-950`, Tailwind's own step, since Flowbite's indigo stops at 900): the same ends in dark
  mode, at 40% on the card and 30% on the panel.
- **Plate** (`indigo-100` at 80%) and **Night Plate** (`indigo-900` at 45%): the rounded plate an illustration stands in.

### Named Rules
**The Rare Accent Rule.** Signal Indigo covers no more than a tenth of any screen — actions and the one current
selection. If two things on a panel are indigo, one of them is wrong.

**The Signal-Not-Decoration Rule.** Colour only ever means something: state, status or action. A limit breach or an
emergency needs a word or an icon beside the hue, and danger red never marks anything that is not a problem — "today" on
a heatmap is outlined in Ink Strong, not red.

**The Change Marker Exception.** A change marker's green and red say only which way a figure moved since the
preliminary, not that it is good or bad; the sign carries the meaning, so the hue is never alone. They stay at caption
size beside the figure and never tint a surface.

**The Integration Brand Exception.** A third-party integration may carry its own brand hue, only on the marks that
identify it — its glyph and the ring around its account avatar — never on actions, text or surfaces. **Discord** and
**Discord Light** (for dark mode, since the base fails 4.5:1 on the dark canvas) are the only such tokens today. They sit
within a few percent of Signal Indigo, so the integration is recognised by its logo shape, not its hue.

**The Depth Tint Exception.** A tinted card's gradient, its tiles and its side panel's wash are atmosphere, not signal:
they mark no state, action or selection, so they don't count against the Rare Accent Rule. They stay at a whisper (the
Depth steps above, never stronger) so the card's real indigo, its opener and the flight deck's faces, still reads as the
accent. Never tint a card to say something or to make it stand out from its neighbours.

**The ETP Sector Wash Exception.** The ETP sector fuel plan is the one surface tinted to set it apart: a 135° wash
from `sky-100` at 80% through white at 70% to `indigo-100` at 70% (dark `sky-950` at 50% through `gray-900` at 40% to
`indigo-950` at 50%), with a `sky-200` stroke and a `sky-800` heading (dark `sky-900` and `sky-300`). The fuel chart
shades the same stretch in `sky-100` (dark `sky-950` at 70%). It marks a stretch of the flight, not a state, so it
carries no meaning a pilot must read and it never appears on a card. Nothing else takes it; a second region that wants
one is a design question, not a copy.

## Typography

**Display / Body Font:** Noto Sans (with `sans-serif`)
**Data Font:** Roboto Mono (with `monospace`), for figures and codes only

**Character:** One humanist sans carries the whole interface — headings, labels, body and controls — so nothing competes
with the data. Anything a user compares or reads as a code switches to Roboto Mono with tabular figures, so digits align
in columns. Headings are bold rather than semibold; hierarchy comes from size and weight steps, not colour.

### Hierarchy
- **Display** (700, 1.875rem, 1.2): page and flight titles.
- **Headline** (700, 1.25rem, 1.4): panel section headings.
- **Title** (700, 1rem, 1.5): card and group titles, such as a rotation name.
- **Body** (400, 0.875rem, 1.43): default interface text; cap prose at 65–75ch, though dense tables may run wider.
- **Caption** (400, 0.75rem, 1.33): city lines, next-action captions and helper text, in Muted.
- **Label** (700, 0.75rem, uppercase, 0.08em): section, card and group headings, table column keys and badges.
- **Figure Label** (400, 0.75rem, sentence case, Muted): the name of a figure or value, whether it sits above it,
  beside it in a key/value row or after a count (`FigureLabel` and `FIGURE_LABEL` in `shared/ui/Display`).
- **Data** (Roboto Mono 700, 1rem, tabular): stat values, block times and every comparable figure. Registrations and
  secondary codes drop to 400 at caption size.
- **Data Display** (Roboto Mono 700, 1.875rem, line-height 1): flight numbers and airport codes on flight cards.

### Named Rules
**The Tailwind Scale Rule.** Every font size is a step of Tailwind's own scale: `text-xs` (12px) up to `text-9xl`, or
its `--text-*` variable in CSS. No custom sizes, no arbitrary values such as `text-[13px]`, and nothing below 12px,
save `text-2xs` (11px), which only the two-row chips (`StackedChip`) use. When
a label needs to read smaller, tighten or lighten it, or enlarge the figure beside it, rather than leave the scale. A
size that only a library accepts as a number, such as a chart axis or a map label, takes the scale's pixel value, and
a map label that grows with zoom starts and ends on a step.

**The Tabular Figures Rule.** Any number a user compares or sums is set in Roboto Mono with tabular figures,
right-aligned in columns, with the unit in a smaller, lighter weight. Never set comparable figures in the proportional
body font.

**The Micro-Caps Rule.** Uppercase tracked text is the system's connective tissue: it heads sections, cards and groups,
keys table columns and fills badges. It never names a figure; that is the Figure Label's job. The project's
`tracking-wide` is 0.06em and `tracking-wider` is 0.08em; never set caps tighter than 0.06em, and never use them for
reading-length text.

**The One-Label Rule.** Every label that names a figure or value uses the Figure Label, across the whole app, so one
panel never mixes it with bold uppercase. Call a figure by the same name on every surface (MFOB, ISA dev, AFOB, ΔEFOB),
put its unit beside the figure (`0.49 t`), not in the label, and write the label in the case it reads in: an
abbreviation keeps its capitals (GS, V/S, ZFW), every other word is sentence case. Three places keep capitals on
purpose: the lifecycle track's phase names, which name a phase rather than the time under it (sentence case in the
Current flight hero, where every stage sits at its narrowest); the Runway and Parking
stand panel headers, which carry their value on the same band; and the NOTOC form, which copies the paper one.

**The Block-Time Rule.** A flight time names its event and its certainty. Label it with the block event — Off-block,
Takeoff, Arrival, On-block — and prefix "Est." or "Sched." unless it is the actual time. Before off-block a card shows
off-block; after off-block it shows on-block. Add the date (`03JAN 2025`) whenever the time is not today in UTC, and
never let the hyphen in "off-block" break across lines.

**The Wordmark Rule.** In prose the name is **MyPreflight**, one word, camel-cased. As a logotype beside the mark it is
**mypreflight**: all lowercase, `my` at 400 and `preflight` at 700, in Signal Indigo Mark. Render it with `Wordmark`
(`app/shared/ui/Wordmark.tsx`); never hand-set the logotype or bold the whole word.

## Layout

Content sits in a centred column capped at 1280px (`max-w-7xl`), or 1792px on the Debrief page, whose charts use the room, with a 12px gutter on phones, 16px from 640px and 24px
from 768px. A persistent sidebar holds navigation from 768px up; below that, a floating top bar and a bottom navigation
bar take over, and the page pads itself clear of both, including safe-area insets.

From 768px the app is a frame and a content panel. The frame is Paper (Night Paper in dark mode) and holds the sidebar,
which has no edge of its own. The page sits in a Canvas panel (Night Canvas) with a 1px Hairline (Night Band) edge and
16px corners, inset 8px from the top, right and bottom of the window, and from the left when the sidebar is collapsed.
The bottom inset grows to the safe-area inset where one exists. The panel scrolls, and a full-bleed view such as the
Tracking map, or a maximised map, fills it and is clipped to its corners. Below 768px there is no frame: the page fills
the screen on Canvas.

Spacing runs on a 6 / 12 / 16 / 24px rhythm. Cards in a grid sit 12px apart; label-to-value pairs sit 6px apart. The
cabin crew dashboard opens with the greeting, "Good morning," at 14px over the pilot's first name at 36px, in the page
rather than the top bar; from 880px of hero width it sits in the room the hero's globe rises into, beside the globe,
and under 480px, on a phone, beside the orb the globe becomes there.
Below it the dashboard runs in three bands, 12px apart: the Current flight hero across the full width while a flight is
current, or the Current location hero between flights; a grid of cards that steps from one column to two at 768px and to three at 1280px, the first
column holding Current location and Postcards, the second Recent flights and the third Next scheduled flight and the
rotation; and Your activity across the full width. In the one column below 768px the cards run in the order a pilot
needs them between flights: Current location when travelling, Next scheduled flight, the rotation, Postcards, then
Recent flights. Density comes from tight groups inside cards, not from shrinking
type.

On coarse pointers every control grows to at least 44px through `pointer-coarse:` variants — buttons to 44px tall, and
inline links gain vertical padding cancelled by negative margin, so the target grows without moving the layout.

## Elevation & Depth

Flat, with overlays that lift. A card is Paper on Canvas, separated by a 1px Hairline and a one-step tonal change; in dark
mode it is Night Paper on Night Canvas with a Night Band edge. A tinted card is the one variation: its fill is a soft
gradient that gives it depth without lifting it, and it still takes no shadow. The content panel is the same step the other way: Canvas
set into a Paper frame, with the same edge. Nothing at rest carries a shadow. Only things that float
above the page — modals and toasts — take a soft ambient shadow, and the modal shadow deepens in dark mode because it
sits on a near-black scrim. The one exception is paper: the postcards and the envelope on the Postcards card, and the
prints and the stack on the Postcards page, are loose sheets lying on it, so each casts a small shadow of its own, and
the surface under them stays flat.

### Shadow Vocabulary
- **Modal lift** (`box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.06)`; dark
  `0 10px 15px -3px rgb(0 0 0 / 0.5), 0 4px 6px -4px rgb(0 0 0 / 0.4)`): a modal panel over its scrim.
- **Toast lift** (`box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)`): a toast floating over
  content.
- **Paper lift** (`box-shadow: 0 6px 14px rgb(15 23 42 / 0.18)`, the envelope `0 8px 18px rgb(15 23 42 / 0.22)`; dark
  `0 8px 18px rgb(0 0 0 / 0.45)` and `0 10px 22px rgb(0 0 0 / 0.5)`): a postcard or the envelope lying on the Postcards
  card, and a print or the stack on the Postcards page.
- **Ceremony lift** (`box-shadow: 0 30px 60px rgb(0 0 0 / 0.5), 0 2px 6px rgb(0 0 0 / 0.3)`): the postcard being opened,
  over the envelope ceremony's scrim, and the postcard open on the Postcards page.

### Tint Vocabulary
- **Card tint** (`linear-gradient(160deg, #ffffff, rgb(240 245 255 / 0.7))`; dark `linear-gradient(160deg, #111827,
  oklch(25.7% 0.09 281.288 / 0.4))`): a tinted card, the gradient running from its top-left corner.
- **Panel wash** (`linear-gradient(to bottom, #ffffff, rgb(240 245 255 / 0.5))`; dark from `gray-950` to Night Depth
  Tint at 30%): a side panel opened from a tinted card (`TINTED_PANEL`).
- **Tile on tint** (Paper at 80% with a Hairline edge at 80%; dark Night Paper at 60% with a Night Band edge): an inner
  tile on a tinted card or panel, translucent so the tint carries through.
- **Plate** (Plate; dark Night Plate): an illustration's base.

### Named Rules
**The Flat Surface Rule.** Surfaces are flat at rest. Separate them with a 1px border and a tonal step, never a drop
shadow; a tinted card's gradient is a fill, not elevation. Shadow belongs only to an overlay leaving the page.

## Shapes

Corners soften by size: 4px on heatmap tiles and inline focus targets, 8px on buttons, inputs, toasts and icon tiles,
12px on modals, sidebar items, inner panels and empty-state wells, and 16px on cards and the content panel. Badges and status pills are fully
round. Cards clip their content to their corners, so anything drawn at a card's edge — a focus ring on a full-width
footer link — must sit inset, and on the corners it shares with the card it takes the card's radius minus the 1px
border (15px inside a 16px card), or the clip cuts the ring where the curve begins. Dashed hairlines mark empty and placeholder wells, empty seats in a stack of faces, and the route line between two
airports. Avatars are fully round, and an illustration's plate takes 12px, like the tiles beside it.

## Components

Precise and tactile: familiar affordances, quiet at rest, with a slight press — controls scale to 0.96 on press over
150ms. Every interactive control ships default, hover, focus, active and disabled states.

### Buttons
- **Shape:** gently rounded (8px), 40px tall at the default size and 44px on touch screens.
- **Primary:** Signal Indigo fill with white text; hover goes to Signal Indigo Deep. For the one primary action on a
  view.
- **Alternative:** Paper fill, 1px Hairline border and Ink text; hover tints to Signal Indigo Tint with a light indigo
  border and Signal Indigo Deep text. For secondary actions, such as Open on the Postcards card and "New travel".
- **Subtle:** transparent, Signal Indigo text, tinting on hover. For low-emphasis links, such as "See all" and
  "History".
- **Focus:** a 2px indigo ring on every variant.

### Badges
- **Style:** fully round pills, uppercase, 0.06em tracking, bold, 11–12px, tint fill with saturated text.
- **State:** the semantic quartet, plus gray and indigo. A delay badge always reads as words — "+12m late" — never a bare
  number.

### Stacked Chips
- **Style** (`StackedChip` in `app/shared/ui/Display/`): a label row over a value row, at least 72px wide, with 8px
  corners and a 1px edge in the tone. The label is `text-2xs` bold caps in `gray-500` on `gray-50` (dark `gray-400` on
  `gray-800`), 20px tall; the value is 24px tall below a rule in the same edge, `text-2xs` bold, figures in 12px mono,
  on the tone's tint: green (`green-100` with `green-700`) when the runway agrees with the ATIS, amber (`amber-100` with
  `amber-700`) for a tailwind, an ATIS that names other runways or a noise window, and white with `gray-700` otherwise.
  The ATIS letter sits in a 14px `gray-700` square beside the label. Every word is trimmed to its cap height, so the
  letters sit centred.
- **Reading:** both rows are `aria-hidden`; a screen reader hears one sentence (`spoken`), such as "Wind: tailwind 8
  knots, crosswind 1 from the right".
- **Use:** the runway's ATIS and wind chips (`RunwayChips`), on the Airport card and in the runway picker, and the
  stand's noise window.

### Cards / Containers
- **Corner Style:** 16px.
- **Background:** Paper, or Night Paper in dark mode, with a 1px Hairline or Night Band edge and no shadow.
- **Header:** an optional band in Paper Band (Night Band in dark), carrying the title in Label type and Muted colour.
- **Internal Padding:** 10px by 12px at the condensed density the dashboard uses; 12px by 14px normal; 14px by 16px
  spacious.
- **Footer link:** a full-width row with an icon tile, a title and a one-line description, used through
  `CardFooterLink`. Its focus ring is inset, so the card's rounded clip cannot cut it.
- **Empty:** a card with nothing to show yet says so through `EmptyState`, centred: a 40px icon tile with 8px corners
  and an inset ring, holding an outline icon (Lucide, 1.75 stroke); a short title in Ink Strong at 14px semibold; one
  line in Muted, balanced and capped near 16rem; and at most one small action. The tile is neutral gray, or Signal
  Indigo Tint when the card asks for an action, which is then the view's one filled button. No dashed well around it.
- **Empty table:** an Operations list with no rows keeps its bar, headers and pager, and one row spanning the table says
  so: a small flat illustration (see Illustrations) to the left of a 16px semibold title, one line in Muted saying what
  will appear or what to do, and at most one small action, never one the bar or page header already has. On a phone the
  drawing stands above the centred text. While the list is first read, gray placeholder rows fill the same height, so
  nothing moves when the answer is empty.
- **Load failure:** a card whose data failed to load says so through `TilePlaceholder` — "Your recent flights could not
  be loaded. Reload the page to try again." — never an empty state.
- **Between flights:** a dashboard card with real data to show keeps its working shape instead of falling back to a
  placeholder. The Current flight hero gives way to the Current location hero (see Dashboard). With no flight in progress and nothing scheduled, the next flight card
  asks for the first step instead, as an `EmptyState` with the indigo tile: "No flight scheduled", one line of copy and
  a small primary button, Add SimBrief ID (opening the SimBrief connection, then the import) or Import from SimBrief.
  Until the pilot's first flight closes, Recent flights is left out and the next flight's column spans two from 1280px. While a flight is in progress it shows "Awaiting dispatch" with the known departure filled in and dashed slots for what
  Operations has yet to decide. `TilePlaceholder` remains for when the location is unknown.

### Tinted Cards (rolling out)
Every new card takes this form, its empty, failed and loading states included. The flat card, a bare `Container` with a
`CardHeader` band, is deprecated: it stays only on cards not yet reworked and is never used in a new component. The Crew
card (`CrewCard` in `app/features/flight/components/Crew/`) is the reference implementation; build new ones from it and
from the shared classes in `app/shared/ui/Layout/tintedCardLayout.ts`, so every tinted card reads alike. A card whose
header is only a title, with an optional aside, starts from the `TintedCard` shell beside them, which sets the surface,
the header row and, given an opener (`TintedCardOpener`, a link), the footer; without one it holds still.
- **Surface:** the Card tint, with the usual 16px corners, 1px Hairline (Night Band) edge, `spacious` padding (14px by
  16px) and 16px between rows. Hover darkens the edge one step, to `gray-300` (dark `gray-700`).
- **Anatomy, top to bottom:** a header row with the title in Label type and Muted colour, and the headline figure at the
  right ("22 on board", the figure in Data type at caption size); the lead row, with the one person or thing in charge as a
  portrait, its name and a role line, and the illustration at its end; the detail as Tiles on tint, side by side from
  18rem of card width (`@2xs`) and stacked below it; and a footer above a Hairline rule, with one named secondary fact
  on the left ("Purser Sabine Wolf") and the opener on the right.
- **The whole card opens:** the opener is the card's only control: Label type in Signal Indigo with a chevron, reading
  what it opens ("Crew list"). Its hit area stretches over the whole card through an `::after` inset at 0 with the card's
  16px radius, and its focus ring is drawn inset on that pseudo-element, so the card's clip never cuts it. It is a link
  where the panel has an address (the briefing's `?document=`) and a button where it opens in place.
- **When a figure leads:** a card about a count rather than a person, such as Passengers (`PassengersSummaryCard`), leads
  with the figure instead of a portrait: the total in Data type at 30px over a caption that says where it comes from ("on
  the final loadsheet"), with the illustration at the row's end. A card that reads a loadsheet puts the Preliminary and
  Final switch at the right of its header row, at its small size (`VariantSwitch size="sm"`: 2px by 8px buttons, 4px
  corners, `tracking-wide`), raised above the opener's overlay so it stays its own control; it opens on the final once
  one is issued, and its panel opens on whichever loadsheet the card shows. Its tiles hold one figure each, the count in Data type with its share beside it in
  mono caption ("Economy 212 72%"), shares rounded so they add up to 100, and the cabin's seat at the tile's end. They
  stay two to a row at every width, a long cabin name wrapping rather than the tiles stacking, and an odd last tile
  spans the row.
- **Fuel card** (`FuelCard` in `app/features/flight/components/Fuel/`): block fuel leads, in Data type at 30px with a
  muted 14px "t" set tight against it (no gap between figure and unit anywhere on the card or its panel), over "Block
  fuel on the final loadsheet". The refueller stands at the row's start, not its end, with 16px to the figure. Below a
  Hairline rule, three fact rows: a 16px icon centred on its row, a caption Muted label taking the spare width and the
  figure at the right in 14px Data type with a 12px muted unit: "Fuel endurance ~9:26h" (block fuel at the plan's
  average flow, the row left out when the plan has no flow), "Planned landing fuel 10.1t" (the plan's landing figure,
  else block less taxi and trip) and "Final reserve 2.9t", the alternate's code after the label ("(KBOS as alternate)")
  when the flight has one, and every code when it has several ("(KBOS, KEWR as alternates)"), since the flight keeps
  them in code order and not the plan's. The footer names when the shown loadsheet was issued, "Plan issued 09:42z" on the
  preliminary and "Final issued 12:18z" on the final, with the date before the time when it was not today, and opens
  the "Fuel plan". Before a loadsheet the card says "No loadsheet has been issued yet." and opens nothing.
- **Loadsheet card** (`LoadsheetSummaryCard` in `app/features/flight/components/FuelAndLoadsheet/`): zero fuel weight
  leads at 30px over "Zero fuel weight on the final loadsheet", with two containers on their dollies at the row's end.
  Payload and Cargo follow as two even Tiles on tint, each figure 16px Data type under its caption Muted label, with a
  change marker on the final. Passengers, crew and block fuel stay on their own cards and are never repeated here. Below
  them two more Tiles, stacked at every width. Load in compartments gives each compartment a line, its name, a 6px gray
  bar and its kilograms; the bar is drawn against the heaviest compartment and has no track, because it shows how the
  load is spread and not how full the hold is. The lines add up to a ruled Deadload. Cold chain says how many shipments
  there are and how many are at risk, then lists only those at risk, riskiest first and by margin, each with a chip and
  its reason. Show all opens the low-risk ones after them, without a chip, and folds them away again. The same shipment
  is listed once with "×3" after it. The footer names the revision and when it was issued, and on the Operations
  loadsheet holds Regenerate manifest and Update. The card opens nothing, so its border stays put on hover
  (`TINTED_STILL`).
- **Airport card** (`BriefingAirportCard` in `app/features/flight/components/Briefing/Airport/`): one per end of the
  flight, two briefing columns wide. It opens nothing, so it has no footer and its border stays put on hover
  (`TINTED_STILL`). The airport leads: its IATA code in Data type at 30px, linked to the Airports library, the name at
  16px beside it, "City, Country · ICAO" in caption Muted under them, and the control tower at the row's end. Every part
  below is a Tile on tint, 12px apart. From 42rem of card width the weather takes the left column and the stand and
  runway the right (1.1 to 1); below that they stack. METAR and TAF share a tile under the weather source switch, and
  the ATIS has its own under its source switch when there are two; both switches take the tinted look (`SourceSwitch
  tone="tinted"`: a `gray-100` track, the chosen source on white in Signal Indigo). The Parking stand and runway tiles
  come in the order the aircraft meets them, the runway first at arrival. Each has its title in Label type with Set or
  Change as a small Alternative button, then its drawing at 96 by 128px beside a caption line ("Stand B42 · Gate ·
  Terminal 1", "Runway 07C · Asphalt · HIRL") and four facts two to a row, each value in 14px over a Figure label:
  Boarding, Guidance, Parking and Fuel for the stand, Heading, Length, Width and Elevation for the runway. Below a
  Hairline rule the stand lists its noise window as a Stacked chip with its note, its services, its de-icing and
  terminal notes, and its operators and position; the runway lists its ATIS and wind chips. An empty slot keeps the
  dashed outline and "Not assigned", with since when it can no longer change.
- **Debrief header** (`DebriefHeader`): a sky band over the two cards, with the sky of the departure airport at takeoff.
  On the left the route by city ("Frankfurt to New York", bold 24px) over the day and the time of day ("Thursday 1
  January, took off at dusk"); on the right takeoff, landing, time in the air and block time in Data type at 24px over
  captions, parted by 1px rules, each shown once its times are known. Clouds drift past a still aircraft in the space
  between. The band is 80px tall, or 56px with 20px type in a window whose page is under 832px tall, or 44px without the
  day and with each caption beside its figure under 704px. The top bar leaves the cities out on this page, since the
  header names them. Under 640px of width the figures stand in one row below the title at 18px, without clouds. It shows
  above the loading cards too, so nothing moves when they fill.
- **Debrief cards** (`app/features/debrief/`): a dense page, read on one screen. From 960px of page width the Takeoff
  and Landing cards share the height under the header, half each and never under 276px, each with Tiles on tint in three
  columns: the runway over the headline figure and its dials, then the two profiles in the order they were flown. The
  charts take the height left over. Narrower, a Takeoff and Landing switch stands above one card and its tiles stack. A
  chart can be pointed at or picked to move that card's moment, so these cards hold controls and open nothing. The
  density comes from what the page leaves out, never from its spacing: 16px of card padding, 12px between tiles and
  inside them, and 12px between chart rows. In a window whose page is under 736px tall the card padding drops to 12px, a
  tile's top and bottom to 8px and the chart rows to 4px apart. Gear and flap changes share one line under the height
  ("Gear down, Flaps 1, 2, 4"), each with its own tick, and an axis leaves out figures closer than 15px. Where a tile
  has under 200px for its charts it keeps two of the three: ground speed goes from the approach and the climb, and G
  from the rotation and the flare, whose peak stands on its dial. Where the runway drawing has under 86px, its distances
  move from below the drawing to beside the title.
- **Debrief colours:** each kind of measurement has one colour, on its line, its swatch and its
  dial: height and sink rate Indigo 500, speed Pink 600 (dark 500), distance from the centreline Sky 600, pitch Teal
  500, G Amber 600. The set is checked for contrast and colour blindness on both papers. The area to the row's zero (one
  G for load) is filled at 12% (dark 20 to 25%). Figures and labels stay in the text colours, and guides stay gray. Only
  this page uses these colours for data.
- **Debrief runway:** the runway from above, on the ground beside it: taxiways, aprons and buildings in the colours of
  MyPreflight Map (the `--chart-*` variables, on `.runway-ground`), turned so the aircraft always moves left to right. A
  margin of ground shows past both ends (5% of its length, 15% before a landing), so the runway is seen to begin and
  end. The ground is to scale; the runway is 18px deep until the zoom makes its true width deeper. It carries its
  threshold bars, numbers and aiming points, the path flown in Sky 300, a Pink dot at 100, 80, 60 and 40 knots, and the
  distances under it like dimensions on a plan. Each exit is named on its own taxiway; the one taken is `yellow-300`,
  with its name on a yellow sign as beside a real runway. Where every exit is on one side, the runway sits towards the
  other. In the air the path lifts at most 4px off the ground over a faint shadow, a hint of height and never a scale;
  the shadow keeps the true distance from the centreline. The approach profile marks the threshold and draws the runway
  from it as a gray strip on the ground.
- **Debrief dials:** the headline figure (sink rate at touchdown, indicated speed at lift-off) stands at 48px, or 36px
  in a narrow column, in one row with four dials: pitch and bank, speed, peak G and the offset from the centreline. On a
  phone the dials stand under it, two to a row. They are drawn like the refueller and the containers: a gray case with a
  two-stop gradient and four screws, a dark face, on a small Plate (`InstrumentCase`), 52px down to 36px as the column
  narrows. Colour is only on the reading: the arc or the line in the measurement's colour. Each has its label, its
  figure and one short note beside it, never a list of labels and values. The page draws no aircraft from the side.
- **Debrief motion** (`debrief.css`): once, when a card first draws, the lines and the path sweep in from left to right,
  the way the flight was flown, over 1.2s; the needles, the horizon and the offset swing from rest to their readings in
  the same time; then the marks, names and distances fade in over 300ms. Zooming, pointing and new data never replay it,
  and with reduced motion everything is there at once.
- **Nothing to split:** when a loadsheet carries no split by cabin, the tiles give way to a box of the same height (one
  row of tiles, or two from three cabins), its 12px corners drawn in a dashed `gray-300` (dark `gray-700`) over Paper at
  40%, holding the flight's seats side by side at 60% opacity and "No cabin split on this loadsheet." below them, all
  centred. The seats are the cabins the flight has, so switching loadsheets moves nothing on the card.
- **Change markers:** a figure on a final document that has a preliminary one beside it says how far it moved, right
  after the figure: the signed difference in mono, semibold and two steps smaller than the figure ("296 −52"; 14px by a
  30px total, 12px in a tile), `+` in `green-600` (dark `green-400`) and `−` (a true minus) in `red-600` (dark
  `red-400`). A figure that did not move takes a light gray circled equals sign (`gray-300`, dark `gray-600`) instead. A
  screen reader hears "52 fewer than the preliminary loadsheet" or "No change from the preliminary loadsheet".
- **Loading and failure:** a skeleton in the card's own shape (a portrait, two lines, two tiles), pulsing unless motion
  is reduced. A failed load is one line with a warning icon that says how to recover: "The crew could not be loaded.
  Reload the page to try again."

### Dashboard
Every card below the top band is a tinted card on the `TintedCard` shell: Current location (shown in the grid while the
pilot travels), Postcards (opening the collection), Recent flights (its three flights in one Tile on tint, opening the
flight history), Next scheduled flight (opening the flight), the rotation (opening it) and Your activity (opening
Statistics). The current flight's empty and load-failure states keep the plain card. A line or a control inside a card
that opens sits above the opener's overlay, so it stays its own target.
- **Current flight hero** (`CurrentFlightHero` in `app/features/flight/components/Dashboard/Main/Hero/`): the top band
  while a flight is current, from release until it closes, and the Current location hero's sibling: the same sky band,
  card, rules, clouds and rising globe. The sky follows the time of day at the departure airport until off-block, then
  at the destination. On the left the title with the registration; the operator's fin and the flight number in Data type
  at 72px (48px under 480px of card width), the card's headline; "Boston to Philadelphia" at 24px and the airport names
  below it. Three figures in Data type at 24px over captions: the reference block time (Block-Time
  Rule) with its delay badge, the distance (the great circle until a live position arrives, then flown with the miles to
  go, and flown once on block) and the block time, with the schedule beside it when they differ. Under 480px, a phone,
  the registration moves beside the flight number, out of the orb's corner, and the figures share one row at 20px with
  captions that wrap, falling back to two a row under a 350px column; the delay badge moves under its caption, so
  every value keeps one line. Over the cloud rule the
  phase with the countdown to the next block event, the lifecycle track in its sky tone (indigo-tinted text and segments
  instead of gray, stage names in sentence case from 28rem; below that one line names the current stage and the next
  with its time), then "Next step" and Manage, the card's one action: the card itself does not open the flight. The
  globe frames the whole route, the whole planet at rest. In the air the flown ADS-B track is solid, the rest of the way
  dashed (the great circle from the aircraft to the destination), and the plane sits at its latest position, scaled to
  the route's length on screen and turned along its track; opening the page draws the track from departure up to the
  aircraft. Airborne without a position, no plane is drawn. On the ground no plane is drawn either (the route dashed
  before off-block, solid after on-block) and the stand control dives to the departure stand, or after on-block the
  arrival stand, or the airport when none is assigned; in the air the globe offers only the globe and Replay. When two
  endpoint labels would overlap, they part to opposite sides. Reduced motion and a globe that cannot draw behave as in
  the Current location hero. The globe opens the flight's Tracking map: its disc is the link, and pointing at it
  thickens the rim. From 768px, with the Tracking map on its globe projection, the globe grows into the Tracking map's
  globe (`globeEntry.ts`): the page swaps underneath, the globe moves to the map's centre and grows to the size the map
  opens at, 520ms with no spring, the flight's cards come down over it once the flight has loaded, and from 60% of the
  way the hero's drawing fades into the map's as the map glides on to its usual view, so the globe never stops. Reduced motion, phones and the flat projection open the page
  with the ordinary page transition. On a phone the globe is the orb described under the Current location hero; it
  keeps no view buttons, since the Tracking map it opens covers the flight, and keeps the © credits button.
- **Current location hero** (`CurrentLocationHero` in `app/features/flight/components/Dashboard/Main/Hero/`): the top
  band between flights. It is a sky band, the modal header's sky for the time of day at the airport (`.sky-band` with
  `data-sky`; in dark mode a quieter version of it, 8% darker and 40% less saturated, so the band never outshines the
  globe), in a 16px-cornered card with an Indigo 300 edge at 60% (dark 20%). On the left the title and the local
  time with its UTC offset, the IATA code in Data type at 72px (60px on phones), the airport's name at 24px and "City,
  Country · ICAO" below it; then up to three figures in Data type at 24px over a caption, two to a row under 480px of card width, parted by 1px rules: the time
  on the ground, ticking, with since when below it, the stand with its terminal, and the aircraft's registration over
  its type. A footer over a rule names how the pilot got there ("Arrived from FRA on DLH400 · 3,349 nm"), with New travel
  and the card's opener, Airport details. Clouds drift along the top of that rule, the same drift as a modal's band.
  On the right a MapLibre globe (`LocationGlobe`) rises out of the card's top edge by up to 120px, so the card reserves
  that room above it and the globe is never cut. It replays the last arrival along the path flown, or its great circle when no path was recorded (a
  travel), then rests on the airport; the stand control dives to the parked aircraft at its stand (`ParkedAircraftPin`), the globe control returns
  and Replay plays the arrival again. Under 880px of card width the globe stacks above the text. Under 480px, a phone,
  the globe is an orb instead (`heroLayout.ts`): a 167px disc in a 200px box whose top rises 104px above the card and
  dips into its top-right corner, with the greeting beside it, so on a 6.1-inch phone or larger the card down to its footer fits the first screen. The local time
  leaves the title row and becomes a fourth figure, "06:33" over "Local time · UTC−5"; the four sit two to a row with
  captions that wrap, and the clock drops its seconds. The orb's credits fold into a © button on its rim that opens
  the credit line, and tapping the orb grows it into the Globe sheet (`GlobeSheet`): the globe at rest and larger, the
  globe, stand and Replay buttons labelled under it, the airport and the arrival, and the credits. With reduced motion
  the globe starts at rest; if the map cannot draw, the card keeps everything but the globe and its controls.
- **Postcards** (`PostcardsBox` in `app/features/postcard/components/Dashboard/`): the header counts the cities
  collected, waiting ones included as on the collection page ("3 of 13 cities"). A stack of real postcards stands at the left, 132 by 176px each with 4px corners and a
  5px paper border, the latest art in front at 4°, the one before it behind at −5° and a blank back at −11° (the back's
  stamp box and lines drawn in CSS, `.postcard-paper--back`). A postcard the pilot has not opened yet waits on top in an
  airmail envelope at −6°, with red and blue stripes and an indigo seal carrying a plane (`SealPlane`); the side then
  reads "New postcard awaits" or "3 new postcards await", "Your first visit to Cape Town" or the cities waiting ("A · B
  · C and 2 more"), and an Open button. With nothing waiting the side reads "Most recent", the city, "Country · ICAO
  date", a progress bar of the cities collected and how many are left. The footer opens the collection. Pointing at the
  card fans the stack, a hint that it opens the collection (`.postcard-card` in `utilities.css`): the blank back turns
  out to −15° and the middle postcard to −8°, the front one lifts 9px to 7° with a deeper shadow, and the envelope rises
  6px without turning, because the ceremony starts from its −6°. Each moves 15 ms after the one behind it, over 200 ms
  with no spring, and all return together when the pointer leaves. The sheets shift right as they turn so the card
  never clips them, and under reduced motion the stack stays still.
- **Envelope ceremony** (`EnvelopeCeremony` in `app/features/postcard/components/Ceremony/`, its timing in
  `EnvelopeChoreography`): the one celebration in the app, and deliberately overdriven. Over a dark scrim the envelope
  grows out of the one on the card, the seal pops, the flap folds back, the card slides out and settles, a postmark
  strikes with the city and the date, the stage shakes once and the card turns over to its art as confetti bursts behind
  it. A caption names the city, its country and its number in the collection, with "Add to collection" or "Add and open
  the next"; adding flies the card into the front of the stack, which gives a small bounce. The postcard is marked seen
  as it is shown. Escape or Close ends it at once, focus stays inside until then, and it is a dialog with a live status
  line. With reduced motion each step is a short fade and no confetti flies. The Postcards page opens waiting postcards
  with the same ceremony, and adding flies the card into the front of the album's stack.
- **Your activity** (`RecentActivityBox` in `app/features/stats/components/Dashboard/`): the full-width band at the
  foot. Total block time leads in Data type at 60px (72px from 640px of card width), with muted "h" and "m" units, over
  how many days it adds up to ("22 days, gate to gate") in Signal Indigo and the date of the first flight, or "The count
  starts with your first flight." before there is one; then four
  figures in Data type at 20px, Flights, Fuel burned (in tonnes), Airports and Countries, side by side from 480px of
  card width and two to a row below it. A Tile on tint, beside the lead from 880px of card width and below it under
  that, carries the distance flown on its way to the Moon and back (`MoonTripTile`): the distance in Data type, how many
  times around the Earth it is, and an Earth and a Moon joined by a path that fills as far as the distance goes, one
  round trip of 415,119 nm, then "To the Moon and back · 69%" and how far is left, or the number of trips and how far into the next. Below
  both, Last 7 days (`WeekTimeline`) in UTC: seven day columns, each flight a bar from off-block to on-block with its
  block time inside when it fits and its flight number and route above, the stops between them a pill with the
  airport, and a line at now. The current flight joins the week from check-in: before off-block a dashed indigo outline
  at its expected times, starting no earlier than now; in the air solid up to now and dashed on to its expected
  on-block; on block solid like the rest. It is the one bar always named: when its label would meet the Now label they
  part around the line, the flight on its own side, and where Now's label could not stay on its line the flight's label
  takes its place. A flight leaving after midnight UTC has no bar yet and is named at the week's end. The summary counts it from on-block, as the totals do, and until then reads "AA4908 in progress" from
  520px of card width. A bar opens its flight, the current one its tracking page, and shows its times on hover or
  focus, an estimated or scheduled time with its certainty mark. The first time the card
  scrolls into view, the week is drawn from the left over 1.8 s with each bar growing as the line reaches it, and the
  distance climbs to its figure over 2 s; it plays once per visit, and under reduced motion both start finished.

### Postcards Page
The pilot's collection at `/my-postcards` is an album (`PostcardAlbum` in `app/features/postcard/components/Collection/`):
the latest postcard on a sky band, the wall of prints, and the cities still to come, in one `@container` column. It
names only the cities the pilot holds; the cities to come are only counted. The order and the search live in the URL
(`order=country`, `q=`), so Back and a shared link keep them. A postcard the envelope ceremony is still opening stays off
the page until it lands, while the counts already include it.
- **Hero** (`PostcardAlbumHero`): the sky band (`.sky-band`) at least 360px tall, 76px below the page's top for the
  stack, at the time of day it is now at the airport of the latest postcard's first landing (`data-sky` from its time
  zone; day when no landing is on record). The latest city leads, bold at 60px (48px under 960px of width, 36px under 560px), balanced and hyphenated, over
  its flag, country and ICAO date in Data type, and "The latest of your 15 postcards." or "Your first postcard." in the
  on-sky muted indigo. A stack of 240 by 320px sheets with a 9px paper border rises out of the band's top edge at the
  right: the art in front at 4°, the one before it at −5° and a blank back at −11°, fanning as the dashboard's does.
  Under 760px the stack stands above the text at 80% and the text centres. A footer under a thin rule, below the
  clouds, counts the cities ("15 of 167 cities", the count in Data type at 30px) and how many are to go ("152 to go", or
  "Every city collected") over the ruler. Before the first postcard the stack is blank and the band reads "No postcards
  yet" and "The cities you reach send you a postcard."
- **Ruler:** one tick per city there is, 2px on a 3px pitch and 14px tall, Signal Indigo up to the cities collected
  (Indigo 300 in dark) and Indigo 950 at 20% after (Indigo 100 at 20% in dark), with a 2px Ink marker at the latest.
  Where a tick would be under 2.5 device pixels the ticks give way to two plain bands, at 70% and 15%. It is an image
  named "15 of 167 cities collected".
- **Toolbar:** Newest first and By country as filter choices, and "Find a city or country" (288px, the full width under
  600px), shown once the pilot holds two postcards. The search ignores case and accents; By country sorts by country,
  then city. A search with no match shows the filter empty state with Clear filter.
- **Wall** (`PostcardWall`): four prints to a row from 880px of width, three from 600px and two below, 28px apart (20px
  under 600px) and 40px between rows (36px under 880px). A print is the art on cream paper (`#f2ece0`, a 7px border,
  4px corners) with Paper lift, tilted by one of six angles between −1.2° and 1.3° that the postcard's id picks, so the
  wall never reshuffles as it is searched. Pointing at it straightens it and lifts it 6px with a deeper shadow over
  200ms. Under it the city in semibold, the ICAO date in Data type at the right, and the flag and country, the date and
  country in `gray-600` (dark `gray-400`), because Muted fails on Canvas.
- **Cities to go:** a pile of three blank backs, then "152 cities still to send you a postcard." and "Land somewhere new,
  and its postcard arrives here in an airmail envelope." It never names a city, and it goes once every city is
  collected.
- **Viewer** (`PostcardViewer`, its motion in `PostcardViewerMotion`): a print, or the front of the stack, opens it. The
  card grows out of the print in 420ms on the morph spring, from the print's size, place and tilt, while the scrim
  fades and blurs in and the print steps out (`data-lifted`). The card is up to 420px wide at 3:4, the art on the
  Ceremony lift with 8px corners. Under it the city at 30px in white, "Country · ICAO date · postcard 13 of 167" in
  `slate-300`, Turn over (then Show the art) and the key hints, which hide on touch screens. Turn over flips the card
  over 450ms to the back the ceremony prints (`PostcardBack`). The round 48px arrows at the sides and ←/→ step through
  the wall's order, sliding the next card 48px in from its side over 220ms. Under 640px the arrows, at 44px, sit either
  side of Turn over, so the card can take the width less 24px a side. Close, Escape and a click beside the card
  close it at once; a copy that takes no clicks folds back into the print over 320ms on the morph fold, fading in its
  last third as the print fades back in, or fades where it stands over 160ms when the print is less than half in view.
  With reduced motion it only fades.
- **Postcard back** (`PostcardBack` in `app/features/postcard/components/`): one back for the ceremony and the viewer.
  Under the message, level with the address lines, the first landing in the city ("First landing", the airport's ICAO
  code and the flight number in Data type, the airport's name on hover) and "Landings", how many times the pilot has
  come on block there; both are left out when no landing is on record. The postmark on the stamp is the one that
  earned the card; every later landing adds a round date stamp in the same indigo over the address side
  (`landingPostmarks`, `postmark.calculation.ts`), in one of seven hand-placed slots with a tilt and a nudge seeded from
  the flight, so a card looks the same on every visit and a new landing never moves the others. Every postmark names
  the city on its upper arc and the airport's ICAO code on its lower arc, the earning one the first landing's airport
  and none when no landing is on record. Older stamps are lighter and the latest sits on top; the API sends the first
  landing and the seven latest, and the count keeps them all. The ceremony shows only the earning postmark. It fills
  its card and steps up its type, stamp, postmark and date stamps from 360px of card width (a container query on
  `.postcard-back`).
- **Loading:** the band and four prints pulse in place; a failed load reads "Your postcards could not be loaded. Reload
  the page to try again."

### Flight History Page
The pilot's logbook at `/flight-history`: every closed flight they captained, in a Paper panel over a full-bleed globe
(`FlightHistoryPanel` and `FlightHistoryStage` in `app/features/flight/components/List/History/`). Cancelled flights
are not in it.
- **Stage:** the globe on a quiet sky tint (`.history-sky`): the day sky band's two blues at 40% over Canvas, `#d8e0f8`
  to `#dde9f8` left to right, and `#13162b` to `#131a2e` in dark, a step above `gray-950`. The sky band itself was too
  loud for a page the routes should lead. The flight page's globe sits on the same tint, so opening a flight doesn't
  change colour.
- **Panel:** 24px in from the stage's top, bottom and left, `clamp(20rem, 32%, 25rem)` wide, 16px corners. The header
  holds "Flight history" (bold 20px) with the count at the right in Data type ("12 flights", or "3 of 12 flights" while
  filtered), the search ("Find a flight, airport or city", 40px) and, with more than one airline flown, a chip for each
  in a row that scrolls sideways: All, then each airline's fin and IATA code in Data type, or the code alone for an
  airline without a fin, 30px tall with 8px corners.
  The pressed chip is Signal Indigo Tint with an indigo border.
- **Months:** a sticky header per month the flights left the stand ("DECEMBER 2026", bold 12px caps at 0.08em) with its
  flights and block time at the right, the figures in Data type ("3 flights · 11h 43m").
- **Row:** the fin in a 32px column; the flight number in bold Data type, the IATA codes with an arrow and, for the
  pilot's first landing in a city, a postage stamp (a 14px dashed-edged stamp with an aircraft, named "First landing in
  New York"); the block time at the right. Under them "Frankfurt to New York" in Muted and the ICAO date in Data type at
  the right. Pointing at or focusing a row tints it Signal Indigo Tint and draws its flight in Signal Indigo on the
  globe.
- **Globe:** the latest 30 flights shown as grey lines, 1.75px (`gray-500` at 60%, `gray-400` at 50% in dark), with a
  small dot at each of their airports. Scrolling the list adds the routes of the older rows it brings into view and
  leaves those already drawn still. A flight without a recorded path draws nothing. The flight pointed at is 3px Signal Indigo with its two airport codes.
- **Filtering:** the rows follow the search as it is typed. Another airline fades the list out over 100ms, swaps its
  rows and scrolls to the top while unseen, and fades them in over 160ms; the globe's routes fade out and back in on the
  same beat. A filter that matches nothing reads "No flights match. Clear the filter".
- **Loading:** six skeleton rows pulse; a failed load reads "Your flight history could not be loaded." with Try again.

### Aircraft History Page
Every airframe the pilot has checked in on, once each, at `/aircraft-history` (`app/features/aircraft/components/History/`),
and one airframe at `/aircraft-history/:id`.
- **Band:** the day sky band (`.sky-band`, 16px corners) with "The aircraft you’ve flown" (bold 30px), one line of copy and
  four figures in Data type at 24px with sentence-case labels under them: airframes, types, airlines and block time,
  split by hairlines. At its right, from 60rem of band width, a 384px column holds the search ("Registration, type,
  airline or airport", 40px, Escape clears it) and, with more than one airline flown, the airline chips Flight history
  uses (All, then fin and IATA code, or the code alone). Its clouds and plane sit between the two columns and are left
  out below 60rem. On a phone the heading and copy are hidden (the heading stays for screen readers), the figures sit in
  one row at 18px and the chips scroll sideways.
- **Airlines:** a section per airline, the airline of the latest check-in first: its fin, its name (semibold 16px) and at the
  right its airframes, flights and block time in Data type ("4 airframes · 10 flights · 12h 50m"). Under it, cards in a
  grid filling 15rem columns, 16px apart.
- **Card:** 16px corners, a Hairline edge, white falling to Indigo 50 at 60%, no shadow. The art stands in an Indigo 100
  plate (12px corners) that starts 46px down a 91px stage, 8px above the plate's foot and at most 224px wide, every type's
  wheels on that one line: each art image is cropped by how much of it lies below the wheels
  (`AIRCRAFT_ART_BELOW_WHEELS_PERCENT`). A type without art shows its code in the plate. Then the registration (bold 24px
  Data type), the type with an Unconfirmed chip when Operations haven't confirmed it, the livery in Muted, and up to two
  routes in Data type ("BOS → PHL") with "and 2 more routes". At the card's foot, over a hairline, the figures two by
  two: flights and block time, then first and last flown as ICAO dates, one "Flown" day when every flight left the stand
  the same day, or "Not yet off block" before the first did; a missing value is a grey en dash. Over a second hairline,
  where it is now: "With you on AA4918" and an indigo dot with Checked in or Flying now, "Now at JFK" and "Where you left
  it" or "Left at PHL 01JAN", or "Location not recorded". The whole card opens the airframe; pointing at it lifts the art
  3px over 300ms (off with reduced motion) and focus rings it in Signal Indigo.
- **Hero:** the sky band with the registration (bold 60px Data type, 48px below 560px), the type (18px), the fin, airline
  and livery in Muted. The aircraft stands on the band's cloud rule at the right, up to 600px wide, its wheels on the
  rule; it never rises out of the band's top edge, which a long, low type couldn't do at a readable size. Below the rule
  the same figures as the card at 24px and, at the right, where it is now as a sentence ("Now at New York JFK. You left
  it at Philadelphia Intl on 01JAN."), with "Open AA4918" while the pilot is flying it. Below 760px the text centres and
  the aircraft stands under it on the rule.
- **Below the hero:** tinted cards. "Your flights with N728AN", three fifths wide: each flight's number in bold Data
  type, route, an orange "Diverted from JFK" chip where it landed elsewhere, the cities, block time and ICAO date, or
  Checked in or Flying now. "Routes flown" beside it: the routes as 2px Signal Indigo great circles on the history sky
  tint, the airports as indigo dots with their codes, a code that would collide left out. "Specifications" sits under
  the flights, in the same column, so a short history leaves no empty ground beside the globe: type code, cruise speed,
  service ceiling, wake category, SELCAL, ETOPS threshold and base. The hold diagram runs full width below. On a phone
  the band's small plane is left out of the hero, where the aircraft art already spans the band.
- **Loading and failure:** a skeleton band and four skeleton cards pulse; a failed load reads "Your aircraft history
  could not be loaded" with Try again, and an empty history "No aircraft yet". A filter that matches nothing offers Clear
  filter.

### Rotations Page
The pilot's rotations at `/rotations` and `/rotations/:id` (`PilotRotationsOverview` and `PilotRotationDetails` in
`app/features/rotation/components/`), read as time: each leg a block bar on a UTC axis, the schedule as an outline with
what was flown laid over it, the ground time at each station between. Operations' rotation pages keep their own table
and editor.
- **Duty timeline** (`RotationTimelineChart`): sized to the rotation, padded by 2.5% (at least 20 minutes) each side. A
  flown leg is a solid Signal Indigo bar; a leg in the air is solid up to now and dashed Indigo 400 beyond; a planned
  leg is dashed Indigo 400 on Signal Indigo Tint; a cancelled one is dashed grey. Ground time is a 10px `gray-200` pill
  with its length below. Station codes stand above in bold Data type (24px in the large size, 18px in a row), at each
  departure and arrival, and give way left to right when they would collide, the last always kept. The large size adds
  the scheduled outline behind each flown leg (Indigo 300 hairline on Signal Indigo Tint, 48px tall around a 32px bar),
  dashed day lines that start below the station codes with the ICAO date above, UTC hours below in steps of 1, 2, 3, 6,
  12 or 24 to fit about one per 56px, and a 2px Ink Strong now line labelled "Now 20:30z" on a Paper backing. The now
  line shows only while a leg is still to fly, and the axis reaches up to 12 hours to take it in. The first time the
  large timeline is seen, its bars grow from the left in order over about 1.4 seconds while the codes and pills fade in
  beside them; reduced motion shows it finished.
- **Active rotation:** a tinted card per rotation under way, ahead of everything else: the fin, the name in bold Data
  type with its status, the airline, legs and dates, Open and the next flight number as the primary button, the large
  timeline, and four figures (legs flown, block time flown, first off-block to last on-block, and the next block event
  with its route and a countdown). Figures carry the Block-Time Rule's certainty: Est. or Sched. wherever an end is not
  actual. The footer holds the next leg's flight plan state when it isn't the current flight, and Rotation details.
- **Completed:** a tinted card (`TintedCard`, no band) titled "Completed", with the count and total block time at the
  right, and a row per finished or cancelled rotation in a Tile on tint, latest first: fin, name in Data type with the
  dates and legs, the row timeline (bars without text, no outline), and the block time at the right. The row opens the
  rotation.
- **Rotation page:** a tinted header with the fin, the name at 30px in Data type, the status, the airline and the
  journey in cities ("Round trip from Frankfurt via New York"), four figures and the large timeline at full width.
  Below, the Legs card (34rem on wide screens, stretched to the Route card's height) beside the Route card, both tinted
  cards with the title in their header row and no band, like the dashboard's. The legs sit in a Tile on tint. A leg row
  gives the flight number (to its history once flown, its tracking page before), route and date, the airport names, then
  off-block, on-block and block time each labelled actual, Est. or Sched., with the schedule under any time that moved
  and "+1" on a next-day on-block. A flown leg's badge says how early or late it came on block ("+9 min late" warning,
  "3 min early" or "On time" success); a leg to fly shows its flight plan state, and every leg of a cancelled rotation
  not yet flown reads Cancelled. Ground time sits between legs on Paper Band. Block event labels keep their hyphen whole
  ("off‑block"), so a narrow column breaks after "Sched.", never inside the word. A cancelled rotation adds a
  Cancellation card under the legs: the reason, then "Cancelled by Alice Doe · 24NOV 08:15z" in Muted.
- **Route:** the legend (Flown, Great circle) at the right of the header row, and the globe in a tile with 12px corners
  and a Hairline edge, on the flight history's sky tint: each leg's recorded path solid and the great circle dashed
  where nothing was recorded, Signal Indigo while no leg is lit. Pointing at or focusing a leg in the timeline, the legs
  or the globe lights it in all three: a ring on its bar, Signal Indigo Tint on its row, and its line at 3.5px Signal
  Indigo while the others turn grey.
- **Loading:** the active card and three rows in a tile pulse. With the flight history unavailable, every time falls
  back to the schedule and says so.

### Faces
People are drawn as their initials, never as photos or generic person icons.
- **Avatar** (`CrewAvatar`): a round tile with the first and last initials in bold, at 28px (`sm`, 12px text), 40px
  (`md`, 14px) or 56px (`lg`, 18px). Two tones: flight deck in Signal Indigo Wash with Signal Indigo Deep initials (dark
  `indigo-900` with `indigo-100`), cabin in Canvas with Ink (dark `gray-700` with `gray-100`). Avatars are `aria-hidden`;
  the name is always in text beside or below them.
- **Portrait:** the one in charge takes the 56px avatar with a 1px `indigo-200` ring offset by 3px (dark `indigo-800`,
  offset on Night Paper), beside the name at 16px and a role line in caption Muted ("Captain · In command").
- **Stack:** up to four 28px faces, each overlapping the one before by 4px with a 2px Paper ring (Night Paper in dark),
  so the overlap reads as a cut, not a smudge. Past four it shows three and a "+N" chip in mono caption, gray in both
  stacks. The count sits under the stack ("16 cabin", the figure in Data type).
- **Empty:** an empty seat is the same circle as a dashed `gray-300` outline (`EmptyCrewAvatar`), with what is missing in
  words beside it ("Not checked in", "Captain only", "None assigned").

### Illustrations
A tinted card may carry one small illustration of what it holds, and its tiles a small glyph each when the tiles are
kinds of one thing. Both are decoration: `aria-hidden`, and never the only place a fact appears.
- **Style:** flat. Simple figures drawn in SVG from the theme's grays (`CrewIllustration` and `PassengersIllustration`,
  their colours in `--clay-*`, `--jacket-*`, `--seat-*`, `--top-*`, `--ink` and `--plate` variables): light heads and
  shirts (`gray-100` to `gray-300`), uniforms and seats in `gray-500` to `gray-600`, travellers' tops in `gray-400` to
  `gray-500` (a step lighter for the figures behind), details in `gray-700`. In dark mode every step moves down the
  scale, and travellers dress darker than their seats so each one stays readable. Gradients are two stops at most one step apart. No radial highlights, photos, 3D renders, fades or drop
  shadows, save the ground drawings' exception below.
- **The plate:** the figures stand in a rounded Plate and rise out of its top edge. The plate's bottom edge is where they
  end, so nothing fades into the card. Overlapping figures are parted by a transparent gap around the front one, cut
  with a mask rather than painted, so the tint shows through it.
- **True to the data:** the scene shows what the card says. The Crew card draws the captain in front, a first officer
  behind only when one is rostered and a flight attendant only when the cabin has crew, and draws nothing until the
  captain checks in. The Passengers card draws travellers in their seats, three from three passengers up (one in front,
  one with long hair and one in headphones behind), fewer for one or two, and none on an empty flight.
- **Seats:** each cabin tile on the Passengers card ends in its seat drawn from the side (`CabinSeatIllustration`),
  34px tall on its own small Plate, facing the figures: economy upright on a two-leg frame, premium economy reclined
  with a calf rest, business a lie-flat lounge on a base inside a winged shell, first a bed with a pillow in a suite
  with a screen. The seats grow with the class, so the four read as a step up at a glance.
- **Supernumeraries:** on a cargo flight the Passengers card becomes Supernumeraries. It counts them from the loadsheet
  alone, with the same switch and change marker, and in the travellers' place draws jump seats folded down from a wall
  slab (`TechnicalSeatsIllustration`): the seat and backrest in the seat grays, a harness and buckle in Ink, one seat
  for each supernumerary up to three, side by side on one Plate. It has no cabin tiles, no empty split box and no
  footer link, because a freighter has no cabins and no passenger list, and its border stays put on hover. The jump
  seat is drawn for 60px; its harness does not read at tile size, so it never stands in for a cabin seat.
- **Refueller:** the Fuel card draws an airport fuel truck from the side (`RefuellerIllustration`, colours in
  `--body-*`, `--box-*`, `--shade`, `--shade-deep`, `--ink`, `--hub`, `--lamp` and `--plate`): a domed tank with seams,
  a stripe, manlids, a top rail and a hazard diamond, a hose-reel cabinet at the rear, a pump cabinet, a cab with a dark
  window, and three wheels, on one Plate. It is drawn whenever the card has a loadsheet, the same at every figure.
- **Empty tables:** each Operations list has one drawing, 120px tall on a ground line over its Plate
  (`EmptyRowIllustration`, colours in `--pale`, `--wall`, `--trim`, `--frame`, `--ink`, `--paper`, `--rule`,
  `--missing`, `--mark` and `--plate`): a stand, a route, a logbook, a hangar, a rotation, a reviewed clock, and rows
  under a magnifier for filters that match nothing. What is missing is a dashed indigo outline, such as the aircraft
  absent from its stand. Airports, cargo holds and cabin layouts reuse the tower, the containers and the seat.
- **Containers:** the Loadsheet card draws two lower-deck containers on a dolly train from the side
  (`ContainersIllustration`, colours in `--box-*`, `--door-*`, `--shade`, `--shade-deep`, `--ink`, `--hub`, `--tag` and
  `--plate`): the cut lower corner, a netted door, a tag and the tow bar, on one Plate, the same at every figure.
- **Earth and Moon:** the Your activity card draws the two in SVG at either end of the trip (`MoonTripTile`): the Earth
  a disc in Indigo 100 with a 1.5px Indigo 400 rim at 60%, a meridian and three parallels, the Moon a smaller disc in
  `gray-200` with a `gray-400` rim and two faint craters (dark: a deep indigo Earth with an Indigo 300 rim, a slate Moon
  with an Indigo 200 rim), each labelled in caption Muted. The trip is a 2.5px Signal Indigo line over a dotted track,
  with a dot where the distance has reached.
- **Postcard art:** the art on a postcard is content, not decoration: the one raster image a card shows, always the
  pilot's own collection, never a stock picture.
- **Control tower:** the Airport card draws a tower beside a low terminal (`ControlTowerIllustration`, colours in
  `--wall-*`, `--cab-*`, `--trim`, `--frame`, `--ink`, `--beacon` and `--plate`), the same at every airport.
- **Parking stand:** the stand tile draws the stand from above (`StandIllustration`; the scene from `standScene` in
  `parking-position/model/calculation/`) on a 96 by 128px Plate with 12px corners. Its grays sit in `--g0` to
  `--g800`, named after their light step; in dark mode each moves two steps down, so the aircraft stays the lightest
  thing on a darker apron. It draws only what the stand and flight say:
  - **Surroundings:** a terminal facing a gate stand, or alongside a taxi-through one; a service road and a light mast
    at a remote stand; the lead-in line from the taxi lane, and the exit ahead of the nose with an arrow on a
    taxi-through stand. An angled stand turns the aircraft 22°.
  - **Aircraft:** at true scale, parked on the stand. `standAircraft` picks the silhouette from the airframe's type
    code first: a high-wing turboprop with propellers, a rear-engine regional jet with a T-tail, an E-Jet, the 757 as a
    single-aisle twin, and four-engine 747 (with its upper deck), A340 and A380 shapes. Any other type is the wide-body
    twin when its weight category is heavy or super, and the single-aisle twin otherwise. Each aircraft fills the tile,
    so a larger one is drawn at a smaller scale and the equipment shrinks with it.
  - **Boarding:** an air bridge to the front door, only at a gate; stairs at the front door, or at the rear one when a
    bridge serves the front; a bus, a painted walkway to the terminal door, or both.
  - **Guidance and fuel:** VDGS on the façade or a pole, a marshaller, a hydrant dispenser or a fuel truck at the right
    wing. The marshaller and the VDGS keep their size at every scale, and the marshaller is drawn at 1.7 times life
    size, so both read on a phone.
- **Runway threshold:** the runway tile draws the threshold as painted, in perspective from the approach
  (`RunwayThresholdIllustration`; the marking from `thresholdMarking` in `runway/model/calculation/`), on the same
  96 by 128px Plate, colours in `--surface-*`, `--soil-*`, `--paint`, `--lamp`, `--lamp-ring` and `--plate`. It draws
  as many threshold bars as the width calls for (4 below 23m, then 6, 8, 12, and 16 from 60m), the designator's digits
  and its L, C or R, the side stripes, the centreline, an aiming point from 800m of length, and edge and threshold
  lights unless the lighting is unknown. A displaced threshold adds its bar and an arrow on the pavement before it.
  Grass and gravel carry no paint.
- **The ground drawings' exception:** the stand and runway drawings are the only illustrations with shading. The stand
  casts flat shadows (the aircraft, its equipment and the bridge in `gray-500` at 22%, offset down and right), and the
  runway fades into its Plate over the top 26px. Without them the plan and the perspective read flat at 96px. The
  knowledge base's design rules allow both for these two drawings ("Ground drawings"). No other illustration takes
  either.
- **Room:** the stand and runway drawings sit in their tiles at every width, 96 by 128px, and the facts beside them
  wrap. The lead illustration sits at the end of the lead row, inside it, 60px tall and at least 16px clear of the rows above and below. It
  appears only from 20rem of card content width (a container query on the card, `@container/crew`,
  `@container/passengers`, `@container/airport`). The refueller leads its row instead and shows from 19rem of content width
  (`@container/fuel`), where the 132px truck and the block fuel figure both fit. The text beside it gets a fixed reserve as wide as the scene (`pe-26` for the crew, `pe-30`
  for the travellers, `pe-32` for the control tower) and wraps, up to three lines, rather than being cut short.

### Side Panels
A card's full list opens in a side panel (`BriefingDocumentDrawer`), the same panel that holds the briefing's long
documents, such as the nav log.
- **Motion:** it slides in from the right edge (`translateX(100%)` to rest) over 380ms on `ease-entrance`, while the
  scrim fades and blurs in over 260ms. Escape, a click on the scrim and the close button play the exit before it
  unmounts: 180ms on `cubic-bezier(0.7, 0, 0.84, 0)`, the scrim fading over 150ms, the panel ignoring the pointer while it
  leaves. Back closes it at once. With reduced motion it only fades, in over 200ms and out over 150ms. Focus moves to the
  panel as it opens and returns to the opener, or the element standing in for it on a shared link, once it closes.
- **Width:** a `content` panel is as wide as what it holds, and at least 26rem.
- **Tint:** a panel opened from a tinted card takes the Panel wash: the crew list, the passenger information list and
  the fuel plan.
- **Fuel plan:** one order before and in flight. The switch at its small size with the issue line at the right, then
  Tiles on tint, two to a row, 12px apart, the same gap as between every box in the panel: Block fuel ("At off-block", with the change marker on a final), Takeoff fuel ("After
  taxi"), Planned landing fuel ("at KJFK"), Fuel endurance ("at 5.46t/h average flow") and Above minimum takeoff fuel
  ("minimum 50.86t"), each figure 16px Data type; an odd last tile spans the row. Then the flight plan's figures as
  chips (cost index, levels, average wind, ground and air distance), and one tile holding the Fuel Build-up and the fuel
  reports. In flight, a Fuel check tile follows: the latest report at 30px with its difference in the report tone, the
  projected landing fuel and its margin over alternate and final reserve, the trend across reports and the next 10°
  check; the tile uses no alarm colour, the figures carry it. Then the fuel on board chart, one axis in tonnes: EFOB
  `indigo-600` solid, MFOB `orange-700` dashed, reports as `teal-600` dots and the projection a dotted teal line to a
  hollow dot (dark `indigo-400`, `orange-600`, `teal-600`); TOC, ETP and TOD as dashed marks, the past greyed behind a
  Now line, a crosshair tooltip and an aria summary; labels sit in a surface halo so lines never cut them. Then, from the
  flight plan: Fuel per flight phase (climb to TOC, cruise to TOD, descent, with time, burn and EFOB); the ETP sector
  fuel plan, from the ETOPS entry point to the exit point (or the oceanic track's first and last fix without ETOPS
  points), the points as white tiles with time over, position, EFOB and MFOB, then burn, time and distance across, and
  for each equal-time point its diversion airports, assumed condition, a split meter of critical fuel against EFOB and
  the margin; the Alternate airport fuel plan; and What if, signed differences in plain ink. A trip CO₂ footnote ends
  the panel. A section with no data is left out, never shown empty. The route figures keep the flight plan's own EFOB;
  when the shown loadsheet loads more or less than the plan's takeoff fuel, a line under the chart says by how much.
  The panel contains its inline size, so it stays at the drawer's 26rem and long lines wrap instead of widening it.
- **Anatomy:** a summary first, as Tiles on tint holding a `StatBlock` each ("Crew 4 + 16", "Souls on board 355"); then
  sections headed in Label type, ruled apart by a Hairline; then rows of 40px faces, each with the name and a role line
  ("First officer · Relief pilot"). A long list of equals, such as the flight attendants, packs into two columns of 28px
  faces from 22rem.

### Rollout
Moved to tinted cards: the Crew card, on the Preflight briefing, the Operations loadsheet and flight history; the
Passengers card, on the Preflight briefing; the Fuel card, on the Preflight briefing, the Operations loadsheet and
flight history, where the fuel plan moved from the card into its side panel; the Loadsheet card, in the same three
places; the Airport card, Departure on the
Preflight briefing and Arrival on the Arrival briefing; the active rotation card, the rotation page's header, Legs,
Route and Cancellation cards, and the Completed card, on Rotations; every card on the Debrief page. Every other card
moves as it is reworked and stays flat until then. Add each card here when it moves.

### Inputs / Fields
- **Style:** Flowbite floating-label inputs on a Paper Band fill with a `gray-300` stroke, 8px corners, 16px text on
  phones (to stop iOS zoom) and 14px from 640px.
- **Focus:** the border shifts to Signal Indigo Mark with an indigo ring.
- **Error / Disabled:** errors take Danger Stroke and a message below the field; disabled fields drop to half opacity.

### Navigation
- **Side nav:** stacked 14px links with 12px corners, Muted at rest, Signal Indigo Tint on hover, and Signal Indigo text
  on Signal Indigo Wash when active. In dark mode the active item is Night Band with white text.
- **Tabs:** the underline variant; the active tab is Signal Indigo text with an indigo underline, and the tab list
  scrolls sideways rather than wrapping.
- **Bottom navigation:** below 768px. A pilot's middle tab is about flying: a raised Signal Indigo pill, Tracking, for
  the flight they are checked in for; between flights a raised outlined pill, Next flight, for the next ready leg of
  their rotations (Signal Indigo Wash while its page is open); with neither it lies flat and dimmed as No flight and leads
  nowhere. While the rotations load it lies flat as Next flight, never claiming there is none. Operations and Admin have tabs of their own.

### Signature: The Fuel Build-up
The fuel build-up (`FuelPlan`, headed "Fuel breakdown") is the system's defining pattern: one vertical ladder of
Roboto Mono figures in the flight plan's order — trip, contingency, alternate, final reserve (and ETOPS or MEL fuel),
the **Minimum takeoff fuel** subtotal, additions marked "+", the **Takeoff fuel** subtotal, "+ Taxi" and the **Block
fuel** total, then the planned fuel at destination and alternate. Each step is one Hairline rule with the same spacing;
no tank gauge. It lives in the Fuel card's side panel, the fuel plan. It embodies The Flight Plan: the derivation is
visible, so the operator can verify every tonne at a glance.

## Do's and Don'ts

### Do:
- **Do** set every comparable figure in Roboto Mono with tabular figures, unit-suffixed and column-aligned.
- **Do** label flight times with their block event and certainty (Est. off-block, Sched. on-block), and add the date when
  it is not today in UTC.
- **Do** keep Signal Indigo to one filled action per view; make the rest Alternative or Subtle.
- **Do** separate surfaces with a 1px border and a tonal step, and keep them flat.
- **Do** show the derivation of computed values — subtotals, running totals, build-ups.
- **Do** pair every status colour with a word or icon, and hold 4.5:1 for text in both themes.
- **Do** tell the user when data failed to load, and how to recover.
- **Do** give every control a 44px target on touch screens, and keep focus rings inset inside clipped cards.
- **Do** honour `prefers-reduced-motion`; keep state transitions around 150ms and entrances on
  `cubic-bezier(0.16, 1, 0.3, 1)`. Side panels slide in over 380ms and out over 180ms, and only fade with reduced motion.
- **Do** give a summary card's full list a side panel, with the whole card as its opener.
- **Do** draw people as initials, the one in charge as a portrait and the rest as stacks of at most four faces.
- **Do** keep an illustration flat, true to the data and inside its row, and leave it out where there is no room.

### Don't:
- **Don't** build a flashy gamer or sci-fi HUD — no neon, no glows, no aggressive dark-mode theatrics, no fake-cockpit
  skeuomorphism.
- **Don't** put white text on Signal Indigo Mark; fill buttons with Signal Indigo.
- **Don't** add drop shadows to cards or panels; only modals, toasts and the postcard papers lift.
- **Don't** set Muted text any lighter, or use `gray-300` for anything a user must read.
- **Don't** let a second filled indigo button compete with the primary action.
- **Don't** show a failed request as an empty state, or a passed estimate as "now".
- **Don't** pulse or animate anything that is not changing. The exceptions are the GSX passenger drawing on the
  account page, which loops while its setting takes effect, and the clouds drifting across a sky band, in a modal's
  header and in the Current location hero; all of them hold still under reduced motion.
- **Don't** reach for a modal by reflex — exhaust inline and progressive-disclosure alternatives first.
- **Don't** fade an illustration into its card or give it a shadow; end it on its plate.
- **Don't** use the depth tint to signal anything, or mix flat and tinted surfaces in one card.
- **Don't** let decoration cut text short; reserve its room and let the text wrap.
