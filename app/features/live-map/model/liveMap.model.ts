import type { Airport } from "~/features/airport/model/airport.model";
import type { AirportMap } from "~/features/airport-map/model/airportMap.model";
import type { Flight, FlightPathElement, FlightServiceType, FlightStatus } from "~/features/flight/model/flight.model";
import type { Gate } from "~/features/gate";
import type { Operator } from "~/features/operator/model/operator.model";
import type { ParkingPosition } from "~/features/parking-position";
import type { Runway } from "~/features/runway";
import type { Terminal } from "~/features/terminal";
import type { Coordinates } from "~/shared/models/coordinates";

export type LiveFlightOperator = Pick<Operator, "icaoCode" | "iataCode" | "shortName">;

export type LiveFlightAirport = Pick<Airport, "icaoCode" | "iataCode">;

export type LivePosition = {
  ageSeconds: number;
  latitude: number;
  longitude: number;
  altitude: number | null;
  groundSpeed: number | null;
  track: number | null;
  isOnGround: boolean | null;
};

export type ApiLiveFlight = {
  id: string;
  flightNumber: string;
  status: FlightStatus;
  serviceType: FlightServiceType;
  operator: LiveFlightOperator;
  registration: string;
  departure: string;
  destination: string;
  position: LivePosition;
};

export type LiveFlight = {
  id: string;
  flightNumber: string;
  status: FlightStatus;
  serviceType: FlightServiceType;
  operator: LiveFlightOperator;
  registration: string;
  departure: LiveFlightAirport;
  destination: LiveFlightAirport;
  position: LivePosition;
};

export enum LiveFlightDetailState {
  Loading = "loading",
  Loaded = "loaded",
  Failed = "failed",
  Gone = "gone",
}

export type LiveFlightDetail = {
  state: LiveFlightDetailState;
  flight: Flight | null;
  path: FlightPathElement[];
};

export type AirportMarker = Pick<
  Airport,
  "id" | "icaoCode" | "iataCode" | "name" | "city" | "country" | "timezone" | "location"
>;

export enum LivePhase {
  AtTheGate = "at-the-gate",
  TaxiingOut = "taxiing-out",
  InTheAir = "in-the-air",
  TaxiingIn = "taxiing-in",
}

export const LIVE_PHASES: LivePhase[] = [
  LivePhase.AtTheGate,
  LivePhase.TaxiingOut,
  LivePhase.InTheAir,
  LivePhase.TaxiingIn,
];

export type LivePhaseGroup = {
  phase: LivePhase;
  flights: LiveFlight[];
};

export enum LivePanelMode {
  List = "list",
  Summary = "summary",
}

export const LIST_MOST_IN_VIEW = 60;
export const SUMMARY_ABOVE_IN_VIEW = 80;
export const LIVE_POLL_MS = 10_000;
export const GROUND_AIRCRAFT_MIN_ZOOM = 11;
export const AIRPORT_CARD_LISTS_AT_MOST = 4;
export const BUSIEST_AIRPORTS_SHOWN = 5;
export const AIRLINES_SHOWN = 8;
export const ROWS_PER_PAGE = 40;

export type LiveView = {
  flightIds: ReadonlySet<string>;
  airportIcaoCodes: ReadonlySet<string>;
};

export const EMPTY_LIVE_VIEW: LiveView = { flightIds: new Set(), airportIcaoCodes: new Set() };

export type LiveFeed = {
  flights: LiveFlight[];
  receivedAt: number;
};

export type ApiLiveFeed = {
  flights: ApiLiveFlight[];
  receivedAt: number;
};

export type ApiRecentFlight = {
  id: string;
  flightNumber: string;
  operator: LiveFlightOperator;
  departure: string;
  destination: string;
  diversion: string | null;
  onBlockTime: string;
};

export type RecentFlight = {
  id: string;
  flightNumber: string;
  operator: LiveFlightOperator;
  departure: LiveFlightAirport;
  destination: LiveFlightAirport;
  diversion: LiveFlightAirport | null;
  onBlockTime: Date;
};

export const RECENT_POLL_MS = 60_000;

// Zoomed in this far, few airports are in view, so each one's outline is read and drawn.
export const AIRPORT_OUTLINE_MIN_ZOOM = 8;
export const AIRPORT_OUTLINES_READ_AT_MOST = 24;

export enum AirportLayoutState {
  Loading = "loading",
  Shown = "shown",
  Hidden = "hidden",
  Failed = "failed",
}

export type AirportLayout = {
  state: AirportLayoutState;
  airport: Airport | null;
  runways: Runway[];
  terminals: Terminal[];
  gates: Gate[];
  parkingPositions: ParkingPosition[];
  chart: AirportMap | null;
};

// Zoomed in this far, the airport a visitor asked for is drawn as MyPreflight Map; further out it is an outline.
export const LIVE_CHART_MIN_ZOOM = 9;

export type LiveMapBounds = {
  south: number;
  west: number;
  north: number;
  east: number;
};

export type ChartedAirport = Pick<AirportLayout, "runways" | "terminals"> & {
  airport: Airport;
  chart: AirportMap;
  bounds: LiveMapBounds;
};

export type LiveMapFrame = {
  key: number;
  bounds: LiveMapBounds;
};

export type LiveAirportAnchor = Coordinates;

export enum LiveFeedState {
  Loading = "loading",
  Ready = "ready",
  Unavailable = "unavailable",
}

export type AirportTraffic = {
  airport: AirportMarker;
  departing: LiveFlight[];
  arriving: LiveFlight[];
  total: number;
};

export type AirlineTraffic = {
  operator: LiveFlightOperator;
  count: number;
};

export type PhaseCount = {
  phase: LivePhase;
  count: number;
};

export type LiveSearchResults = {
  flights: LiveFlight[];
  airports: AirportMarker[];
  flightId: string | null;
};

export type ScreenBox = {
  left: number;
  top: number;
  width: number;
  height: number;
};

export type LabelCandidate = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

export type PlacedLabel = {
  id: string;
  offsetX: number;
  offsetY: number;
};

export type LiveMapInsets = {
  left: number;
  bottom: number;
};

export type LiveMapFocus = {
  key: number;
  latitude: number;
  longitude: number;
};

export enum LiveViewCause {
  Move = "move",
  Data = "data",
}

export type LiveViewChange = {
  view: LiveView;
  zoom: number;
  center: Coordinates;
  cause: LiveViewCause;
};
