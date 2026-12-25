import type { Aircraft } from "~/features/aircraft";
import type { Airport } from "~/features/airport";
import type { CabinClass, Deck } from "~/features/cabin-layout/model/cabinLayout.model";
import { parseTimesheet } from "~/features/flight/model/mapper/flight.mapper";
import type { ApiFlightResponse } from "~/features/flight/request";
import type { Operator } from "~/features/operator";

export enum FlightStatus {
  Created = "created",
  Ready = "ready",
  CheckedIn = "checked_in",
  BoardingStarted = "boarding_started",
  BoardingFinished = "boarding_finished",
  TaxiingOut = "taxiing_out",
  InCruise = "in_cruise",
  TaxiingIn = "taxiing_in",
  OnBlock = "on_block",
  OffboardingStarted = "offboarding_started",
  OffboardingFinished = "offboarding_finished",
  Closed = "closed",
  Cancelled = "cancelled",
}

export type StatusWindow = {
  from: FlightStatus;
  until: FlightStatus;
};

export enum AirportOnFlightType {
  Departure = "departure",
  Destination = "destination",
  DestinationAlternate = "destination_alternate",
  EtopsEntry = "etops_entry",
  EtopsExit = "etops_exit",
  EnrouteAlternate = "enroute_alternate",
}

export enum FlightPhase {
  Emergency = "emergency",
  Upcoming = "upcoming",
  Ongoing = "ongoing",
  Finished = "finished",
  Closed = "closed",
}

export type ListedFlightPhase = FlightPhase.Upcoming | FlightPhase.Ongoing | FlightPhase.Finished;

export enum FlightListSort {
  CreatedAt = "createdAt",
  ScheduledOffBlockTime = "scheduledOffBlockTime",
  ActualOnBlockTime = "actualOnBlockTime",
}

export enum FlightListOrder {
  Ascending = "asc",
  Descending = "desc",
}

export enum Tracking {
  Disabled = "disabled",
  Private = "private",
  Public = "public",
}

export type AirportOnFlight = Airport & {
  type: AirportOnFlightType;
};

export type FlightCrew = {
  pilots: number;
  reliefPilots: number;
  cabinCrew: number;
};

export type Pilot = {
  id: string;
  name: string;
  pilotLicenseId: string;
  totalFlightTime: number;
};

export type CrewMember = {
  id: string;
  name: string;
  email: string;
  operatorId: string;
  role: string;
  createdAt: string;
};

export type FuelBreakdown = {
  block: number;
  taxi: number;
  trip: number;
  alternate: number;
  reserve: number;
  contingencyType: string | null;
  contingencyAmount: number;
  mel: number;
  atc: number;
  wxx: number;
  extra: number;
  tankering: number;
  etops?: number;
  minTakeoff?: number;
  planTakeoff?: number;
  planLanding?: number;
  averageFuelFlow?: number;
  maxTanks?: number;
};

export type Loadsheet = {
  flightCrew: FlightCrew;
  passengers: number;
  passengersByCabin?: Partial<Record<CabinClass, number>> | null;
  cargo: number;
  payload: number;
  zeroFuelWeight: number;
  blockFuel: number;
  fuel: FuelBreakdown | null;
};

export type FlightLoadsheet = Loadsheet & {
  id: string;
  revision: number;
  isFinal: boolean;
  issuedById: string | null;
  issuedAt: Date;
  finalisedAt: Date | null;
  flightPlanRelease: number | null;
};

export type Loadsheets = {
  preliminary: FlightLoadsheet | null;
  final: FlightLoadsheet | null;
};

export enum PassengerStatus {
  Boarded = "boarded",
  NoShow = "no_show",
}

export enum SpecialServiceRequest {
  Infant = "INFT",
  WheelchairToRamp = "WCHR",
  WheelchairToSteps = "WCHS",
  WheelchairToSeat = "WCHC",
  WheelchairDryBattery = "WCBD",
  WheelchairWetBattery = "WCBW",
  WheelchairLithiumBattery = "WCLB",
  Stretcher = "STCR",
  MedicalCase = "MEDA",
  UnaccompaniedMinor = "UMNR",
  Blind = "BLND",
  Deaf = "DEAF",
  MeetAndAssist = "MAAS",
  PetInCabin = "PETC",
  DeporteeEscorted = "DEPA",
  DeporteeUnescorted = "DEPU",
  Inadmissible = "INAD",
}

export type ManifestPassenger = {
  designator: string;
  deck: Deck;
  cabin: CabinClass;
  name: string;
  pnr: string;
  status: PassengerStatus;
  ssr: SpecialServiceRequest | null;
};

export type FlightManifest = {
  flightId: string;
  cabinLayout: string;
  cabinLayoutRevision: number;
  regeneratedAt: string | null;
  revision: number;
  passengerCount: number;
  passengersByCabin: Partial<Record<CabinClass, number>>;
  passengers: ManifestPassenger[];
};

export enum FlightSource {
  Manual = "manual",
  SimBrief = "simbrief",
}

export enum FlightServiceType {
  Passenger = "passenger",
  Cargo = "cargo",
}

export class Flight {
  id: string;
  flightNumber: string;
  callsign: string;
  tracking: Tracking;
  source: FlightSource;
  serviceType: FlightServiceType;
  airports: AirportOnFlight[];
  aircraft: Aircraft;
  operator: Operator;
  pilot: Pilot | null;
  timesheet: Timesheet;
  status: FlightStatus;
  departureParkingPositionId: string | null;
  departureRunwayId: string | null;
  arrivalParkingPositionId: string | null;
  arrivalRunwayId: string | null;
  hasActiveEmergency: boolean;
  isOffBlockDelayed: boolean;
  isFlightDiverted: boolean;
  hasFlightPath: boolean;
  isPlannedByOperations: boolean;
  actualFuelBurned: number | null;
  createdAt: Date;

  constructor(flight: ApiFlightResponse) {
    this.id = flight.id;
    this.flightNumber = flight.flightNumber;
    this.source = flight.source as FlightSource;
    this.serviceType = flight.serviceType;
    this.callsign = flight.callsign;
    this.airports = flight.airports;
    this.tracking = flight.tracking;
    this.aircraft = flight.aircraft;
    this.operator = flight.operator;
    this.pilot = flight.pilot ?? null;
    this.timesheet = parseTimesheet(flight.timesheet);
    this.status = flight.status;
    this.departureParkingPositionId = flight.departureParkingPositionId;
    this.departureRunwayId = flight.departureRunwayId;
    this.arrivalParkingPositionId = flight.arrivalParkingPositionId;
    this.arrivalRunwayId = flight.arrivalRunwayId;
    this.hasActiveEmergency = flight.isEmergencyDeclared ?? false;
    this.isOffBlockDelayed = flight.isOffBlockDelayed ?? false;
    this.isFlightDiverted = flight.isFlightDiverted ?? false;
    this.hasFlightPath = flight.hasFlightPath;
    this.isPlannedByOperations = flight.isPlannedByOperations;
    this.actualFuelBurned = flight.actualFuelBurned ?? null;
    this.createdAt = new Date(flight.createdAt);
  }

  get departureAirport(): AirportOnFlight {
    return this.airports.find((airport) => airport.type === AirportOnFlightType.Departure) as AirportOnFlight;
  }

  get destinationAirport(): AirportOnFlight {
    return this.airports.find((airport) => airport.type === AirportOnFlightType.Destination) as AirportOnFlight;
  }

  get destinationAlternates(): AirportOnFlight[] {
    return this.airports.filter((airport) => airport.type === AirportOnFlightType.DestinationAlternate);
  }

  airportsOfTypes(types: AirportOnFlightType[]): AirportOnFlight[] {
    return this.airports.filter((airport) => types.includes(airport.type));
  }

  get orderedAirports(): AirportOnFlight[] {
    const isDeparture = (airport: AirportOnFlight) => airport.type === AirportOnFlightType.Departure;
    const isDestination = (airport: AirportOnFlight) => airport.type === AirportOnFlightType.Destination;

    return [
      ...this.airports.filter(isDeparture),
      ...this.airports.filter((airport) => !isDeparture(airport) && !isDestination(airport)),
      ...this.airports.filter(isDestination),
    ];
  }

  get flightNumberWithoutSpaces(): string {
    return this.flightNumber.replace(/\s+/g, "");
  }
}

export type FlightOfp = {
  ofpContent: string;
  ofpDocumentUrl: string;
  runwayAnalysis: string;
};

export enum FlightEventScope {
  System = "system",
  Operations = "operations",
  User = "user",
}

export enum FlightEventType {
  FlightWasCreated = "flight.created",
  PreliminaryLoadsheetWasUpdated = "flight.preliminary-loadsheet-updated",
  PassengerManifestWasRegenerated = "flight.passenger-manifest-regenerated",
  ScheduledTimesheetWasUpdated = "flight.scheduled-timesheet-updated",
  PredictedTimesheetWasUpdated = "flight.predicted-timesheet-updated",
  EstimatedTimesheetWasUpdated = "flight.estimated-timesheet-updated",
  DepartureParkingPositionWasChanged = "flight.departure-parking-position-changed",
  DepartureRunwayWasChanged = "flight.departure-runway-changed",
  ArrivalParkingPositionWasChanged = "flight.arrival-parking-position-changed",
  ArrivalRunwayWasChanged = "flight.arrival-runway-changed",
  AtcCallsignWasChanged = "flight.atc-callsign-changed",
  FlightWasReleased = "flight.released",
  CaptainWasAssigned = "flight.captain-assigned",
  PilotCheckedIn = "flight.pilot-checked-in",
  BoardingWasStarted = "flight.boarding-started",
  BoardingWasFinished = "flight.boarding-finished",
  LivePositionReceived = "flight.live-position-received",
  OffBlockWasReported = "flight.off-block-reported",
  TakeoffWasReported = "flight.takeoff-reported",
  ArrivalWasReported = "flight.arrival-reported",
  OnBlockWasReported = "flight.on-block-reported",
  OffboardingWasStarted = "flight.offboarding-started",
  OffboardingWasFinished = "flight.offboarding-finished",
  FlightWasClosed = "flight.closed",
  FlightWasCancelled = "flight.cancelled",
  ReplacementFlightWasScheduled = "flight.replacement-scheduled",
  FlightTrackWasSaved = "flight.track-saved",
  EmergencyWasDeclared = "flight.emergency-declared",
  EmergencyWasUpdated = "flight.emergency-updated",
  EmergencyWasResolved = "flight.emergency-resolved",
  DiversionWasReported = "flight.diversion-reported",
  DiversionWasUpdated = "flight.diversion-updated",
  DelayRequestWasCreated = "flight.delay-request-created",
  DelayReportWasFiled = "flight.delay-report-filed",
  DelayReportWasAccepted = "flight.delay-report-accepted",
  DelayReportWasRejected = "flight.delay-report-rejected",
  TurnaroundServiceWasChanged = "flight.turnaround-service-changed",
  FlightPlanRevisionWasFound = "flight.plan-revision-found",
  FlightPlanRevisionWasAccepted = "flight.plan-revision-accepted",
  FlightPlanRevisionWasRejected = "flight.plan-revision-rejected",
}

export type FlightEvent = {
  id: string;
  scope: FlightEventScope;
  type: FlightEventType;
  payload: Record<string, unknown>;
  actor: {
    id: string;
    name: string;
  } | null;
  createdAt: Date;
};

export enum GroundServiceSource {
  Manual = "manual",
  Override = "override",
  Gsx = "gsx",
}

export enum GroundHandlingService {
  Boarding = "boarding",
  Deboarding = "deboarding",
}

export enum GroundHandlingState {
  Requested = "requested",
  Performing = "performing",
  Completed = "completed",
  Bypassed = "bypassed",
}

export type GroundHandlingCount = {
  done: number;
  total: number;
  estimatedDoneAt: Date | null;
};

export type GroundHandlingHold = GroundHandlingCount & {
  hold: string;
  unit: string;
  trip: number | null;
  trips: number | null;
};

export type GroundHandling = {
  flightId: string;
  service: GroundHandlingService;
  state: GroundHandlingState;
  startedAt: Date;
  lastSeenAt: Date;
  completedAt: Date | null;
  passengers: GroundHandlingCount | null;
  bagsPercent: number | null;
  holds: GroundHandlingHold[];
  estimatedCompletionAt: Date | null;
};

export type GroundHandlings = Partial<Record<GroundHandlingService, GroundHandling>>;

export type FlightPathElement = {
  callsign: string;
  date: string;
  latitude: number;
  longitude: number;
  altitude?: number;
  groundSpeed?: number;
  track?: number;
  verticalRate?: number;
  squawk?: string;
  isOnGround?: boolean;
  alert?: boolean;
  emergency?: boolean;
  spi?: boolean;
};

export interface Schedule {
  offBlockTime: Date | null;
  takeoffTime: Date | null;
  arrivalTime: Date | null;
  onBlockTime: Date | null;
}

export interface FilledSchedule {
  offBlockTime: Date;
  takeoffTime: Date;
  arrivalTime: Date;
  onBlockTime: Date;
}

export interface Timesheet {
  scheduled: FilledSchedule;
  estimated?: FilledSchedule;
  actual?: Schedule;
  predicted?: Schedule;
}
