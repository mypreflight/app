import type { Airport } from "~/features/airport";
import type { Gate } from "~/features/gate";
import type { ParkingPosition } from "~/features/parking-position";
import type { Runway } from "~/features/runway";
import type { ApproachPath, Ring, RunwayThreshold } from "~/features/runway/model/runwayMarkings.model";
import type { Terminal } from "~/features/terminal";

export type RunwayUse = "arrival" | "departure";

export type GlobeAirportScene = {
  airport: Airport;
  runways: Runway[];
  assignedRunwayId: string | null;
  assignedRunwayUse?: RunwayUse;
  terminals: Terminal[];
  gates: Gate[];
  parkingPositions: ParkingPosition[];
  assignedParkingPositionId: string | null;
};

export type GlobeRunwayDesignator = {
  threshold: RunwayThreshold;
  active: boolean;
  onActiveRunway: boolean;
  bearing: number;
  edge: [number, number];
  course: string;
  widthAtZoomZero: number;
};

export type GlobeRunwayLength = {
  key: string;
  position: [number, number];
  bearing: number;
  length: number;
  widthAtZoomZero: number;
  active: boolean;
};

export type GlobeApproach = ApproachPath & { bearing: number };

export type GlobeRunwayMark = { ring: Ring; narrowAtZoomZero: number };
