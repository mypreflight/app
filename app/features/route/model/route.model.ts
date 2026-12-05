import type { Coordinates } from "~/shared/models/coordinates";

export type PlannedRouteWindLevel = {
  altitude: number;
  direction: number;
  speed: number;
  oat: number;
};

export type PlannedRouteWind = {
  direction: number | null;
  speed: number | null;
  levels: PlannedRouteWindLevel[];
};

export type PlannedRouteFuel = {
  flow: number | null;
  leg: number | null;
  used: number | null;
  minimumOnBoard: number | null;
  plannedOnBoard: number | null;
};

export type PlannedRouteFuelReport = {
  actualOnBoard: number;
  reportedAt: string;
};

export type FixFuelReading = {
  actualOnBoard: number;
  reportedAt: Date;
};

export type ReportFixFuel = (ordinal: number, reading: FixFuelReading) => Promise<void>;

export type PlannedRouteFix = {
  ordinal: number;
  ident: string;
  latitude: number;
  longitude: number;
  altitude: number;
  elapsedSeconds: number;
  distanceNm: number | null;
  trackTrue: number | null;
  trackMag: number | null;
  viaAirway: string | null;
  stage: string;
  fuel: PlannedRouteFuel;
  fuelReport: PlannedRouteFuelReport | null;
  oat: number | null;
  isaDeviation: number | null;
  tropopause: number | null;
  mora: number | null;
  fir: string | null;
  wind: PlannedRouteWind;
};

export type PlannedRoute = {
  route: string | null;
  atcRoute: string | null;
  fixes: PlannedRouteFix[];
};

export enum EtopsPointKind {
  Entry = "entry",
  Exit = "exit",
  EqualTime = "equal_time",
  Critical = "critical",
}

export type EtopsDiversionAirport = {
  airportId: string;
  ordinal: number;
};

export type EtopsPointFuel = {
  estimatedOnBoard: number | null;
  minimumOnBoard: number | null;
  critical: number | null;
  diversionBurn: number | null;
  diversionSeconds: number | null;
  diversionAltitude: number | null;
};

export type EtopsPoint = {
  kind: EtopsPointKind;
  ordinal: number;
  isCritical: boolean;
  adequateAirportId: string | null;
  position: Coordinates;
  elapsedSeconds: number;
  condition: string | null;
  diversionAirports: EtopsDiversionAirport[];
  fuel?: EtopsPointFuel | null;
};

export type EtopsAirport = {
  airportId: string;
  suitabilityStart: string;
  suitabilityEnd: string;
  plannedRunway: string | null;
  forecastCeiling: number | null;
  forecastVisibility: number | null;
  transitionAltitude: number | null;
  transitionLevel: number | null;
};

export type EtopsPlan = {
  ruleMinutes: number | null;
  ruleRadiusNm: number | null;
  thresholdMinutes: number | null;
  thresholdRadiusNm: number | null;
  points: EtopsPoint[];
  airports: EtopsAirport[];
};

export enum OceanicRouting {
  Track = "track",
  TrackGeometry = "track_geometry",
  Random = "random",
}

export enum OceanicDirection {
  East = "east",
  West = "west",
}

export type OceanicTrackFix = {
  ident: string;
  latitude: number;
  longitude: number;
};

export type OceanicTrack = {
  identifier: string;
  direction: OceanicDirection;
  tmi: string;
  issuingOca: string | null;
  route: string | null;
  levels: number[];
  validFrom: string | null;
  validTo: string | null;
  fixes: OceanicTrackFix[];
};

export type OceanicCrossing = {
  routing: OceanicRouting;
  trackId: string | null;
  direction: OceanicDirection | null;
  tracks: OceanicTrack[];
};

export enum FuelImpactKind {
  LevelMinus6000 = "level_minus_6000",
  LevelMinus4000 = "level_minus_4000",
  LevelMinus2000 = "level_minus_2000",
  LevelPlus2000 = "level_plus_2000",
  LevelPlus4000 = "level_plus_4000",
  LevelPlus6000 = "level_plus_6000",
  CostIndexHigher = "cost_index_higher",
  CostIndexLower = "cost_index_lower",
  ZeroFuelWeightPlus1000 = "zero_fuel_weight_plus_1000",
  ZeroFuelWeightMinus1000 = "zero_fuel_weight_minus_1000",
}

export type FuelImpact = {
  kind: FuelImpactKind;
  timeSeconds: number | null;
  timeDifferenceSeconds: number | null;
  tripBurnKg: number | null;
  burnDifferenceKg: number | null;
  rampFuelKg: number | null;
  initialAltitude: number | null;
  costIndex: number | null;
};

export type AlternateLeg = {
  airportId: string;
  ordinal: number;
  distanceNm: number | null;
  airDistanceNm: number | null;
  cruiseAltitude: number | null;
  timeSeconds: number | null;
  burnKg: number | null;
  averageWindComponent: number | null;
};

export type StepClimb = {
  ident: string;
  altitude: number;
};

export type FlightFuelPlan = {
  costIndex: number | null;
  initialAltitude: number | null;
  stepClimbs: StepClimb[];
  averageWindComponent: number | null;
  routeDistanceNm: number | null;
  airDistanceNm: number | null;
  alternates: AlternateLeg[];
  impacts: FuelImpact[];
};

export type EtopsBriefing = {
  etops: EtopsPlan | null;
  route: PlannedRoute;
  oceanicCrossing: OceanicCrossing;
  fuelPlan?: FlightFuelPlan | null;
};
