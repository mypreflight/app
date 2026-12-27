import { type AircraftReposition, RepositionType } from "~/features/aircraft/model/aircraft.model";
import {
  type AircraftMovement,
  type FlightMovement,
  REPOSITIONED,
  type RepositionMovement,
} from "~/features/aircraft/model/aircraftMovement.model";
import { resolveBlockTime } from "~/features/flight/model/calculation/blockEvents.calculation";
import type { Flight } from "~/features/flight/model/flight.model";
import { dayRangeOf, isWithinDays } from "~/shared/lib/dayRange";
import { anyOfFilter, type TableFilter, textFilter } from "~/shared/lib/tableFilters";
import type { ListOrder } from "~/shared/ui/DataTable/dataTable.model";

function movementOfFlight(flight: Flight): FlightMovement {
  const { time } = resolveBlockTime("offBlockTime", flight.timesheet);

  return { kind: "flight", id: flight.id, time, position: time.getTime(), flight };
}

function movementOfReposition(reposition: AircraftReposition, flights: FlightMovement[]): RepositionMovement {
  const time = new Date(reposition.createdAt);
  const served = flights.find(({ id }) => id === reposition.flightId);
  const position = served === undefined ? time.getTime() : served.position - 1;

  return { kind: "reposition", id: reposition.id, time, position, reposition };
}

export function movementsOf(flights: Flight[], repositions: AircraftReposition[]): AircraftMovement[] {
  const flown = flights.map(movementOfFlight);
  const moved = repositions
    .filter(({ type }) => type !== RepositionType.PerformingFlight)
    .map((reposition) => movementOfReposition(reposition, flown));

  return [...flown, ...moved];
}

export function movementsInOrder(movements: AircraftMovement[], order: ListOrder): AircraftMovement[] {
  const oldest = movements.toSorted((left, right) => left.position - right.position || left.id.localeCompare(right.id));

  return order === "oldest" ? oldest : oldest.reverse();
}

export function departureOf(movement: AircraftMovement): string {
  return movement.kind === "flight" ? movement.flight.departureAirport.id : movement.reposition.departureAirport.id;
}

export function arrivalOf(movement: AircraftMovement): string {
  return movement.kind === "flight" ? movement.flight.destinationAirport.id : movement.reposition.destinationAirport.id;
}

export function statusOf(movement: AircraftMovement): string {
  return movement.kind === "flight" ? movement.flight.status : REPOSITIONED;
}

export const MOVEMENT_FILTERS: TableFilter<AircraftMovement>[] = [
  textFilter("search", (movement) =>
    movement.kind === "flight" ? [movement.flight.flightNumber, movement.flight.pilot?.name] : [],
  ),
  {
    params: ["from", "to"],
    accepts: ({ time }, params) => isWithinDays(dayRangeOf(params.get("from"), params.get("to")), time),
  },
  anyOfFilter("departure", (movement) => [departureOf(movement)]),
  anyOfFilter("arrival", (movement) => [arrivalOf(movement)]),
  anyOfFilter("status", (movement) => [statusOf(movement)]),
];
