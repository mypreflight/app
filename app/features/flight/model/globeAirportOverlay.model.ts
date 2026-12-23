import type { Airport } from "~/features/airport";
import type { Gate } from "~/features/gate";
import type { ParkingPosition } from "~/features/parking-position";
import type { Runway } from "~/features/runway";
import type { Ring, RunwayThreshold } from "~/features/runway/model/runwayMarkings.model";
import type { Terminal } from "~/features/terminal";

export type GlobeAirportScene = {
  airport: Airport;
  runways: Runway[];
  terminals: Terminal[];
  gates: Gate[];
  parkingPositions: ParkingPosition[];
};

export type GlobeRunwayDesignator = {
  threshold: RunwayThreshold;
  edge: [number, number];
  course: string;
};

export type GlobeRunwayLength = {
  key: string;
  position: [number, number];
  bearing: number;
  length: number;
};

export type GlobeRunwayMark = { ring: Ring; narrowAtZoomZero: number };
