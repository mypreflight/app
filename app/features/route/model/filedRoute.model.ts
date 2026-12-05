export type RouteEndpoint = {
  icao: string;
  runway: string | null;
};

export type RouteEndpoints = {
  departure: RouteEndpoint;
  destination: RouteEndpoint;
};

export type RouteFigure = {
  prefix?: string;
  value: string;
  unit: string | null;
};

export enum RouteLevelStep {
  Climb = "climb",
  Descent = "descent",
}

export type RouteClearance = {
  speed: RouteFigure | null;
  level: RouteFigure | null;
  step: RouteLevelStep | null;
};

export enum RouteProcedure {
  Sid = "sid",
  Star = "star",
}

export enum RouteTokenKind {
  Airport = "airport",
  Procedure = "procedure",
  Waypoint = "waypoint",
  Airway = "airway",
  Clearance = "clearance",
  OceanicTrack = "oceanic_track",
}

export type RouteTokenBody =
  | {
      kind: RouteTokenKind.Airport;
      text: string;
      runway: string | null;
      ordinal: number | null;
      isDestination: boolean;
    }
  | { kind: RouteTokenKind.Procedure; text: string; procedure: RouteProcedure }
  | { kind: RouteTokenKind.Waypoint; text: string; ordinal: number | null; clearance: RouteClearance | null }
  | { kind: RouteTokenKind.Airway; text: string }
  | { kind: RouteTokenKind.Clearance; clearance: RouteClearance }
  | { kind: RouteTokenKind.OceanicTrack; designator: string | null; segment: RouteToken[] };

export type RouteToken = RouteTokenBody & { id: string };
