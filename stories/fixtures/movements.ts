import {
  type AircraftReposition,
  type RepositionAirport,
  RepositionStatus,
  RepositionType,
} from "~/features/aircraft/model/aircraft.model";
import type { Airport } from "~/features/airport/model/airport.model";
import { boston, n724an, newYork, philadelphia } from "./fleet";

function repositionAirport({ id, name, iataCode }: Airport): RepositionAirport {
  return { id, name, iataCode };
}

function hoursFromNow(hours: number): string {
  return new Date(Date.now() + hours * 3_600_000).toISOString();
}

const byOperations: AircraftReposition = {
  id: "by-operations",
  aircraftId: n724an.id,
  type: RepositionType.DeadHeadManual,
  status: RepositionStatus.Finished,
  departureAirport: repositionAirport(philadelphia),
  destinationAirport: repositionAirport(newYork),
  distance: 80.4,
  flightId: null,
  createdAt: hoursFromNow(-1),
  updatedAt: null,
};

export const repositions: AircraftReposition[] = [
  byOperations,
  {
    ...byOperations,
    id: "at-check-in",
    type: RepositionType.DeadHeadAutomatic,
    departureAirport: repositionAirport(newYork),
    destinationAirport: repositionAirport(boston),
    distance: 162,
    flightId: "flown",
    createdAt: hoursFromNow(-0.5),
  },
  { ...byOperations, id: "with-a-flight", type: RepositionType.PerformingFlight, flightId: "flown" },
];
