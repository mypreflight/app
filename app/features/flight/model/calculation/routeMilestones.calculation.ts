import type { RouteMilestones } from "~/features/flight/model/trackingView.model";
import {
  type OceanicCrossing,
  OceanicRouting,
  type OceanicTrack,
  type PlannedRouteFix,
} from "~/features/route/model/route.model";

const DESCENT_STAGE = "DSC";

const COORDINATE_TOLERANCE = 0.01;

/** A fix named by its position, such as 54N020W, 5430N03000W, 5420N or 54N20. */
const COORDINATE_NAMED = /^(?:\d{2,4}[NS]\d{2,5}[EW]?|\d{4}[NSEW]|\d{2}[NSEW]\d{2})$/;

/** One position-named fix can stand anywhere; a crossing without a track is a string of them. */
const FEWEST_CROSSING_FIXES = 2;

function timeOver(fix: PlannedRouteFix, takeoffTime: Date): Date {
  return new Date(takeoffTime.getTime() + fix.elapsedSeconds * 1000);
}

export function topOfDescentAt(fixes: PlannedRouteFix[], takeoffTime: Date | null): Date | null {
  const firstDescent = fixes.findIndex((fix) => fix.stage === DESCENT_STAGE);

  return takeoffTime === null || firstDescent < 1 ? null : timeOver(fixes[firstDescent - 1], takeoffTime);
}

export function hasOceanicTrack(crossing: OceanicCrossing | null | undefined): boolean {
  return crossing !== null && crossing !== undefined && crossing.routing !== OceanicRouting.Random;
}

export function flownTrack(crossing: OceanicCrossing | null | undefined): OceanicTrack | null {
  if (!hasOceanicTrack(crossing) || crossing === null || crossing === undefined) {
    return null;
  }

  return crossing.tracks.find((track) => track.identifier === crossing.trackId) ?? null;
}

function isOnTrack(fix: PlannedRouteFix, track: OceanicTrack): boolean {
  const routeIdents = new Set((track.route ?? "").split(/\s+/).filter(Boolean));

  return (
    routeIdents.has(fix.ident) ||
    track.fixes.some(
      (trackFix) =>
        Math.abs(trackFix.latitude - fix.latitude) < COORDINATE_TOLERANCE &&
        Math.abs(trackFix.longitude - fix.longitude) < COORDINATE_TOLERANCE,
    )
  );
}

export function enRouteFixes(fixes: PlannedRouteFix[]): PlannedRouteFix[] {
  return fixes.slice(1, -1);
}

/** A crossing without a track, from the fix before its first position-named one to the fix after its last. */
function randomRouteFixes(fixes: PlannedRouteFix[]): PlannedRouteFix[] {
  const named = fixes.flatMap(({ ident }, index) => (COORDINATE_NAMED.test(ident) ? [index] : []));

  return named.length < FEWEST_CROSSING_FIXES
    ? []
    : fixes.slice(Math.max(0, named[0] - 1), named[named.length - 1] + 2);
}

export function oceanicFixes(
  fixes: PlannedRouteFix[],
  crossing: OceanicCrossing | null | undefined,
): PlannedRouteFix[] {
  const track = flownTrack(crossing);

  if (track !== null) {
    return fixes.filter((fix) => isOnTrack(fix, track));
  }

  return hasOceanicTrack(crossing) ? [] : randomRouteFixes(fixes);
}

/** Times come from the plan counted from the actual takeoff, so there are none before it. */
export function routeMilestones(
  fixes: PlannedRouteFix[],
  crossing: OceanicCrossing | null | undefined,
  takeoffTime: Date | null,
): RouteMilestones {
  const oceanic = oceanicFixes(fixes, crossing);
  const entry = oceanic.at(0);
  const exit = oceanic.at(-1);

  return {
    hasOceanicSector: hasOceanicTrack(crossing) || oceanic.length > 0,
    oceanicEntry: entry === undefined || takeoffTime === null ? null : timeOver(entry, takeoffTime),
    oceanicExit: exit === undefined || takeoffTime === null ? null : timeOver(exit, takeoffTime),
    topOfDescent: topOfDescentAt(fixes, takeoffTime),
  };
}

/** The crossing moves as a whole with the entry time the pilot gives, once the flight is in the air. */
export function withEntryAt(milestones: RouteMilestones, at: Date): RouteMilestones {
  const { oceanicEntry, oceanicExit } = milestones;
  if (oceanicEntry === null || oceanicExit === null) {
    return milestones;
  }

  return {
    ...milestones,
    oceanicEntry: at,
    oceanicExit: new Date(oceanicExit.getTime() + at.getTime() - oceanicEntry.getTime()),
  };
}
