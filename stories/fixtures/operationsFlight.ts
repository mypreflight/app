import { Flight, FlightStatus } from "~/features/flight";
import type { ApiFlightResponse } from "~/features/flight/request";
import aa2021 from "./frankfurt-new-york.json";
import lh82 from "./frankfurt-new-york-nat.json";

function asPlanned(source: unknown, status: FlightStatus): Flight {
  const flight = structuredClone(source) as ApiFlightResponse;
  flight.status = status;
  flight.timesheet = { scheduled: flight.timesheet.scheduled };
  return new Flight(flight);
}

export function plannedFlight(status = FlightStatus.Created): Flight {
  return asPlanned(lh82, status);
}

export function plannedFreighter(status = FlightStatus.Created): Flight {
  return asPlanned(aa2021, status);
}

export function withoutCabinLayout(flight: Flight): Flight {
  flight.aircraft = { ...flight.aircraft, cabinLayout: null };
  return flight;
}
