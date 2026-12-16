import type { Airport } from "~/features/airport";
import { Continent, DataQuality } from "~/features/airport/model/airport.model";
import { type Gate, GateCategory } from "~/features/gate/model/gate.model";
import type { ParkingPosition } from "~/features/parking-position";
import type { Runway } from "~/features/runway";
import type { Terminal } from "~/features/terminal";
import assignments from "./frankfurt-departure-assignments.json";
import runways from "./frankfurt-runways.json";

export const frankfurt: Airport = {
  id: "f35c094a-bec5-4803-be32-bd80a14b441a",
  icaoCode: "EDDF",
  iataCode: "FRA",
  city: { id: "0b6a3c55-62a4-4e1b-9d1c-4f5e2a7b8c90", name: "Frankfurt" },
  name: "Frankfurt am Main",
  country: { code: "DE", name: "Germany" },
  timezone: "Europe/Berlin",
  continent: Continent.Europe,
  dataQuality: DataQuality.Flagship,
  location: { latitude: 50.0333, longitude: 8.5706 },
  shape: null,
};

export const frankfurtTerminals = assignments.terminals as unknown as Terminal[];

export const frankfurtStand = assignments.parkingPosition as unknown as ParkingPosition;

export const frankfurtRunwayList = runways as unknown as Runway[];

export const frankfurtGate: Gate = {
  id: "5c1e2f7a-93b4-4d6e-8a0c-2b7f9e4d1a36",
  airportId: frankfurt.id,
  terminalId: frankfurtStand.terminalId,
  name: "B42",
  category: GateCategory.NonSchengen,
  parkingPositionId: frankfurtStand.id,
  coordinates: { latitude: 50.04702, longitude: 8.57401 },
};

export const frankfurtTerminal = frankfurtTerminals[0];

export const frankfurtRunway = assignments.runway as unknown as Runway;
