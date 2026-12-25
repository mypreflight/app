import type { Aircraft } from "~/features/aircraft";
import type { CabinClass } from "~/features/cabin-layout/model/cabinLayout.model";
import type {
  FlightCancellationReason,
  FlightCanceller,
  StatedCancellationReason,
} from "~/features/flight/model/cancellation.model";
import type {
  AirportOnFlight,
  AirportOnFlightType,
  FlightCrew,
  FlightServiceType,
  FlightStatus,
  FuelBreakdown,
  GroundHandlingService,
  GroundHandlingState,
  Pilot,
  Tracking,
} from "~/features/flight/model/flight.model";
import type {
  FlightPlanChanges,
  FlightPlanRevision,
  PendingFlightPlanRevision,
} from "~/features/flight/model/flightPlanRevision.model";
import type { GsxConnection, SimulatorConnection } from "~/features/flight/model/transponderStatus.model";
import type { Operator } from "~/features/operator";

export type ApiGroundHandlingCountResponse = {
  done: number;
  total: number;
  estimatedDoneAt: string | null;
};

export type ApiGroundHandlingHoldResponse = ApiGroundHandlingCountResponse & {
  hold: string;
  unit: string;
  trip: number | null;
  trips: number | null;
};

export type ApiGroundHandlingResponse = {
  flightId: string;
  service: GroundHandlingService;
  state: GroundHandlingState;
  startedAt: string;
  lastSeenAt: string;
  completedAt: string | null;
  passengers: ApiGroundHandlingCountResponse | null;
  bagsPercent: number | null;
  holds: ApiGroundHandlingHoldResponse[];
  estimatedCompletionAt: string | null;
};

export type ApiTransponderStatusResponse = {
  flightId: string;
  simulator: SimulatorConnection;
  gsx: GsxConnection;
  localFeedPort?: number | null;
  ageSeconds: number;
};

export type AlternateAirportRequest = {
  airportId: string;
  type: AirportOnFlightType;
};

export type CreateFlightRequest = Omit<
  ApiFlightResponse,
  | "id"
  | "airports"
  | "aircraft"
  | "operator"
  | "pilot"
  | "status"
  | "source"
  | "createdAt"
  | "departureParkingPositionId"
  | "departureRunwayId"
  | "arrivalParkingPositionId"
  | "arrivalRunwayId"
  | "hasFlightPath"
  | "isPlannedByOperations"
  | "actualFuelBurned"
  | "serviceType"
> & {
  alternateAirports: AlternateAirportRequest[];
};

export type CloseFlightRequest = {
  actualFuelBurned: number;
};

export type CancelFlightRequest = {
  reason: StatedCancellationReason;
  note: string | null;
  flyAgain: boolean;
};

export type ApiFlightCancellationResponse = {
  reason: FlightCancellationReason;
  note: string | null;
  statusAtCancellation: FlightStatus;
  cancelledBy: FlightCanceller;
  cancelledAt: string;
  replacementFlightId: string | null;
};

export type ReportFixFuelRequest = {
  actualOnBoard: number;
  reportedAt: string;
};

export type ApiPlanTimes = {
  offBlockTime: string;
  takeoffTime: string;
  arrivalTime: string;
  onBlockTime: string;
};

export type ApiFlightPlanRevisionResponse = Omit<FlightPlanRevision, "generatedAt" | "foundAt" | "decidedAt"> & {
  generatedAt: string | null;
  foundAt: string;
  decidedAt: string | null;
};

export type ApiPendingFlightPlanRevisionResponse = ApiFlightPlanRevisionResponse &
  Omit<PendingFlightPlanRevision, keyof FlightPlanRevision | "changes"> & {
    changes: Omit<FlightPlanChanges, "estimatedTimes"> & {
      estimatedTimes: { before: ApiPlanTimes; after: ApiPlanTimes } | null;
    };
  };

export type ApiFlightPlanRevisionsResponse = {
  pending: ApiPendingFlightPlanRevisionResponse | null;
  revisions: ApiFlightPlanRevisionResponse[];
};

export type ApiFlightLoadsheetResponse = {
  id: string;
  revision: number;
  isFinal: boolean;
  issuedById: string | null;
  issuedAt: string;
  finalisedAt: string | null;
  flightPlanRelease: number | null;
  flightCrew: FlightCrew;
  passengers: number;
  passengersByCabin: Partial<Record<CabinClass, number>> | null;
  cargo: number;
  payload: number;
  zeroFuelWeight: number;
  blockFuel: number;
  fuel: FuelBreakdown | null;
};

export type ApiFlightResponse = {
  id: string;
  flightNumber: string;
  callsign: string;
  airports: AirportOnFlight[];
  departureAirportId: string;
  destinationAirportId: string;
  aircraftId: string;
  aircraft: Aircraft;
  operatorId: string;
  operator: Operator;
  pilot: Pilot | null;
  source: string;
  serviceType: FlightServiceType;
  timesheet: {
    scheduled: {
      offBlockTime: string;
      takeoffTime: string;
      arrivalTime: string;
      onBlockTime: string;
    };
    estimated?: {
      offBlockTime: string;
      takeoffTime: string;
      arrivalTime: string;
      onBlockTime: string;
    };
    actual?: {
      offBlockTime: string | null;
      takeoffTime: string | null;
      arrivalTime: string | null;
      onBlockTime: string | null;
    };
    predicted?: {
      offBlockTime: string | null;
      takeoffTime: string | null;
      arrivalTime: string | null;
      onBlockTime: string | null;
    };
  };
  status: FlightStatus;
  tracking: Tracking;
  departureParkingPositionId: string | null;
  departureRunwayId: string | null;
  arrivalParkingPositionId: string | null;
  arrivalRunwayId: string | null;
  isEmergencyDeclared?: boolean;
  isOffBlockDelayed?: boolean;
  isFlightDiverted?: boolean;
  hasFlightPath: boolean;
  isPlannedByOperations: boolean;
  actualFuelBurned: number | null;
  createdAt: string;
};
