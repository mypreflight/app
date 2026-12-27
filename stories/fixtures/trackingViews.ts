import { FlightStatus } from "~/features/flight";
import { oceanicFixes } from "~/features/flight/model/calculation/routeMilestones.calculation";
import type { FlightPathElement } from "~/features/flight/model/flight.model";
import type { OceanicEntry } from "~/features/flight/model/oceanicEntry.model";
import type { MapAirport } from "~/features/flight/model/routeSearch.model";
import type { PlannedRouteFix } from "~/features/route/model/route.model";
import { natAirports, natBriefing, natFlight, takeoffOf } from "./briefing";

const MINUTE = 60_000;

export const NOW = new Date();

export function minutesFromNow(minutes: number): Date {
  return new Date(NOW.getTime() + minutes * MINUTE);
}

export const crossingFixes: PlannedRouteFix[] = oceanicFixes(natBriefing.route.fixes, natBriefing.oceanicCrossing);

export const etopsAirports: MapAirport[] = (natBriefing.etops?.airports ?? []).flatMap(
  ({ airportId }) => natAirports.get(airportId) ?? [],
);

const plannedEntry = new Date(
  takeoffOf(natFlight(FlightStatus.InCruise)).getTime() + crossingFixes[0].elapsedSeconds * 1000,
);

export const BEFORE_THE_ENTRY = new Date(plannedEntry.getTime() - 84 * MINUTE);

export function oceanicEntry(minutesLater = 0): OceanicEntry {
  return {
    fix: crossingFixes[0].ident,
    at: new Date(plannedEntry.getTime() + minutesLater * MINUTE),
    planned: plannedEntry,
    isSetByPilot: minutesLater !== 0,
  };
}

export function aircraftAt(latitude: number, longitude: number, change: Partial<FlightPathElement> = {}) {
  const position: FlightPathElement = {
    callsign: "DLH82",
    date: NOW.toISOString(),
    latitude,
    longitude,
    altitude: 38_000,
    groundSpeed: 474,
    track: 285,
    isOnGround: false,
    ...change,
  };

  return position;
}
