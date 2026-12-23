import type { Runway } from "~/features/runway/model/runway.model";
import type { Coordinates } from "~/shared/models/coordinates";

export type RecordedMoment = Coordinates & {
  at: number;
  altitude: number;
  onGround: boolean;
  groundSpeed: number | null;
  indicatedAirspeed: number | null;
  pitch: number | null;
  bank: number | null;
  heading: number | null;
  gForce: number | null;
  gearDown: boolean | null;
  flapsHandle: number | null;
  onRunway: boolean | null;
  slewActive: boolean | null;
  simulationRate: number | null;
};

export type RecordedTouchdown = {
  at: number;
  verticalSpeed: number;
  pitch: number;
  bank: number;
};

export type ProfileRecording = {
  moments: RecordedMoment[];
  touchdowns: RecordedTouchdown[];
};

export type FramePosition = {
  along: number;
  right: number;
};

export type GroundLane = {
  id: string;
  name: string | null;
  path: FramePosition[];
};

export type GroundPlot = {
  id: string;
  outlines: FramePosition[][];
};

export type TaxiwayExit = {
  key: string;
  name: string;
  along: number;
  side: 1 | -1;
};

export type RunwayGround = {
  taxiways: GroundLane[];
  aprons: GroundPlot[];
  buildings: GroundPlot[];
  exits: TaxiwayExit[];
};

export type RunwayFrame = {
  runway: Runway | null;
  opposite: Runway | null;
  origin: Coordinates;
  bearing: number;
  width: number;
  pavementStart: number;
  pavementEnd: number;
  isMeasured: boolean;
};

export type TracePoint = {
  moment: RecordedMoment;
  at: number;
  along: number;
  right: number;
  height: number;
  flown: number;
  sinkRate: number | null;
};

export enum ConfigurationKind {
  Gear = "gear",
  Flaps = "flaps",
}

export type ConfigurationChange = {
  at: number;
  kind: ConfigurationKind;
  label: string;
};

export type SimulationCaveat = {
  highestRate: number | null;
  slewed: boolean;
};

export type SpeedMark = {
  knots: number;
  point: TracePoint;
};

export type RunwaySpan = {
  key: string;
  label: string;
  summary: string;
  from: number;
  to: number;
};

export enum DebriefPart {
  Takeoff = "takeoff",
  Landing = "landing",
}

type RecordedPart = {
  frame: RunwayFrame;
  ground: RunwayGround;
  key: TracePoint;
  trace: TracePoint[];
  closeUp: TracePoint[];
  configuration: ConfigurationChange[];
  caveat: SimulationCaveat | null;
  peakG: TracePoint | null;
};

export type Climb = {
  fromHeight: number;
  toHeight: number;
  rate: number;
  gradient: number;
};

export type TakeoffDebrief = RecordedPart & {
  part: DebriefPart.Takeoff;
  rollStart: TracePoint;
  rollLength: number;
  widestOnRoll: TracePoint;
  climb: Climb | null;
};

export type LandingDebrief = RecordedPart & {
  part: DebriefPart.Landing;
  sinkRate: number | null;
  isSinkFromSimulator: boolean;
  pitch: number | null;
  bank: number | null;
  thresholdHeight: number | null;
  exit: TracePoint | null;
  exitTaxiway: TaxiwayExit | null;
  speedMarks: SpeedMark[];
  bounces: number;
  earlierLandings: number;
};

export type FlightDebrief = {
  takeoff: TakeoffDebrief | null;
  landing: LandingDebrief | null;
};
