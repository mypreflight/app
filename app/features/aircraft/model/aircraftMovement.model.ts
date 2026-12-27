import type { AircraftReposition } from "~/features/aircraft/model/aircraft.model";
import type { Flight } from "~/features/flight/model/flight.model";

export type FlightMovement = {
  kind: "flight";
  id: string;
  time: Date;
  position: number;
  flight: Flight;
};

export type RepositionMovement = {
  kind: "reposition";
  id: string;
  time: Date;
  position: number;
  reposition: AircraftReposition;
};

export type AircraftMovement = FlightMovement | RepositionMovement;

export const REPOSITIONED = "repositioned";
