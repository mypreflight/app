import { FlightStatus } from "~/features/flight/model/flight.model";
import {
  GROUND_AIRCRAFT_MIN_ZOOM,
  LIVE_PHASES,
  type LiveFlight,
  LivePhase,
  type LivePhaseGroup,
  type PhaseCount,
} from "~/features/live-map/model/liveMap.model";

const PHASE_OF_STATUS: Partial<Record<FlightStatus, LivePhase>> = {
  [FlightStatus.CheckedIn]: LivePhase.AtTheGate,
  [FlightStatus.BoardingStarted]: LivePhase.AtTheGate,
  [FlightStatus.BoardingFinished]: LivePhase.AtTheGate,
  [FlightStatus.TaxiingOut]: LivePhase.TaxiingOut,
  [FlightStatus.InCruise]: LivePhase.InTheAir,
  [FlightStatus.TaxiingIn]: LivePhase.TaxiingIn,
};

export function livePhaseOf(status: FlightStatus): LivePhase {
  return PHASE_OF_STATUS[status] ?? LivePhase.TaxiingIn;
}

function flightNumberDigits(flight: LiveFlight): number {
  const { flightNumber } = flight;
  const { iataCode } = flight.operator;
  const suffix = flightNumber.startsWith(iataCode) ? flightNumber.slice(iataCode.length) : flightNumber;
  const digits = Number.parseInt(suffix.replace(/^\D+/, ""), 10);

  return Number.isNaN(digits) ? Number.MAX_SAFE_INTEGER : digits;
}

export function compareLiveFlights(a: LiveFlight, b: LiveFlight): number {
  return (
    a.operator.iataCode.localeCompare(b.operator.iataCode) ||
    flightNumberDigits(a) - flightNumberDigits(b) ||
    a.flightNumber.localeCompare(b.flightNumber) ||
    a.id.localeCompare(b.id)
  );
}

export function groupByPhase(flights: LiveFlight[]): LivePhaseGroup[] {
  const sorted = [...flights].sort(compareLiveFlights);

  return LIVE_PHASES.map((phase) => ({
    phase,
    flights: sorted.filter((flight) => livePhaseOf(flight.status) === phase),
  })).filter((group) => group.flights.length > 0);
}

export function flightsInPhase(flights: LiveFlight[], phase: LivePhase): LiveFlight[] {
  return flights.filter((flight) => livePhaseOf(flight.status) === phase).sort(compareLiveFlights);
}

export function phaseCounts(flights: LiveFlight[]): PhaseCount[] {
  return LIVE_PHASES.map((phase) => ({
    phase,
    count: flights.filter((flight) => livePhaseOf(flight.status) === phase).length,
  }));
}

export function isOnGround(flight: LiveFlight): boolean {
  return flight.position.isOnGround ?? livePhaseOf(flight.status) !== LivePhase.InTheAir;
}

export function isDrawn(flight: LiveFlight, zoom: number, selectedId: string | null): boolean {
  return flight.id === selectedId || !isOnGround(flight) || zoom >= GROUND_AIRCRAFT_MIN_ZOOM;
}
