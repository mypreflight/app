import { type FlightEventScope, FlightStatus } from "~/features/flight/model/flight.model";

export enum FlightPlanRevisionStatus {
  Imported = "imported",
  Pending = "pending",
  Accepted = "accepted",
  Rejected = "rejected",
  Superseded = "superseded",
  Expired = "expired",
}

export enum FlightPlanUpdateScope {
  Full = "full",
  PlanOnly = "plan_only",
}

export type TextChange = { before: string | null; after: string | null };

export type NumberChange = { before: number | null; after: number | null };

export type PlanTimes = {
  offBlockTime: Date;
  takeoffTime: Date;
  arrivalTime: Date;
  onBlockTime: Date;
};

export type EstimatedTimesChange = { before: PlanTimes; after: PlanTimes };

export type AirportListChange = {
  before: string[];
  after: string[];
  added: string[];
  removed: string[];
};

export type EtopsChange = {
  before: boolean;
  after: boolean;
  airportsAdded: string[];
  airportsRemoved: string[];
};

export type LoadsheetChange = {
  applies: boolean;
  currentRevision: number | null;
  nextRevision: number | null;
  replacesOperationsRevision: boolean;
  passengers: NumberChange;
  plannedPassengers: number;
  seats: number | null;
  cappedAtSeats: boolean;
  cargo: NumberChange;
  payload: NumberChange;
  zeroFuelWeight: NumberChange;
  blockFuel: NumberChange;
  redrawsPassengerList: boolean;
  redrawsCargoManifest: boolean;
};

export type FlightPlanChanges = {
  flightNumber: TextChange | null;
  atcCallsign: TextChange | null;
  estimatedTimes: EstimatedTimesChange | null;
  route: TextChange | null;
  cruiseAltitude: NumberChange | null;
  routeDistance: NumberChange | null;
  timeEnroute: NumberChange | null;
  alternates: AirportListChange | null;
  enrouteAlternate: TextChange | null;
  etops: EtopsChange | null;
  departureRunway: TextChange | null;
  arrivalRunway: TextChange | null;
  tripFuel: NumberChange | null;
  loadsheet: LoadsheetChange | null;
};

export type FlightPlanRevision = {
  id: string;
  release: number | null;
  generatedAt: Date | null;
  status: FlightPlanRevisionStatus;
  foundAt: Date;
  decidedAt: Date | null;
  decidedBy: { id: string; name: string } | null;
  decidedByScope: FlightEventScope | null;
};

export type PendingFlightPlanRevision = FlightPlanRevision & {
  basedOnRelease: number | null;
  scope: FlightPlanUpdateScope;
  acceptRefusal: string | null;
  changes: FlightPlanChanges;
};

export type FlightPlanRevisions = {
  pending: PendingFlightPlanRevision | null;
  revisions: FlightPlanRevision[];
};

export const FLIGHT_PLAN_REVIEWABLE_STATUSES = [
  FlightStatus.Created,
  FlightStatus.Ready,
  FlightStatus.CheckedIn,
  FlightStatus.BoardingStarted,
  FlightStatus.BoardingFinished,
] as const;

export const NO_FLIGHT_PLAN_REVISIONS: FlightPlanRevisions = { pending: null, revisions: [] };
