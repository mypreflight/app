import type { FlightHistoryAirport, FlightHistoryEntry } from "~/features/aircraft/model/aircraft.model";

export type AircraftStatusView =
  | { kind: "parked"; airport: FlightHistoryAirport | null; since: Date | null; flight: FlightHistoryEntry | null }
  | { kind: "assigned"; flight: FlightHistoryEntry }
  | { kind: "cruise"; flight: FlightHistoryEntry }
  | { kind: "unknown" };
