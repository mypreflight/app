import { fn } from "storybook/test";
import type { AirportWeatherReport } from "~/features/airport";
import { Continent } from "~/features/airport/model/airport.model";
import type { CabinSeatMap } from "~/features/cabin-layout/model/cabinLayout.model";
import { type Flight, FlightStatus, type ManifestPassenger } from "~/features/flight";
import type { TrackedFlightContextType } from "~/features/flight/hooks/useTrackedFlight";
import type { TrackingViewState } from "~/features/flight/hooks/useTrackingView";
import type { BriefingDocument } from "~/features/flight/model/briefingDocument.model";
import { latestLoadsheets } from "~/features/flight/model/calculation/loadsheets.calculation";
import { oceanicFixes } from "~/features/flight/model/calculation/routeMilestones.calculation";
import {
  currentTrackingView,
  offeredTrackingViews,
} from "~/features/flight/model/calculation/trackingView.calculation";
import type { Pilot } from "~/features/flight/model/flight.model";
import { parseFlightLoadsheet } from "~/features/flight/model/mapper/loadsheets.mapper";
import { trackFlightPath } from "~/features/flight/model/mapper/trackingView.mapper";
import { NO_ROUTE_MILESTONES, type TrackingView } from "~/features/flight/model/trackingView.model";
import type { ApiFlightLoadsheetResponse } from "~/features/flight/request";
import type { RouteBriefingState } from "~/features/route/hooks/useRouteBriefing";
import type { EtopsBriefing } from "~/features/route/model/route.model";
import type { Runway } from "~/features/runway";
import type { ServiceStubs } from "../support/api";
import { notamClosures } from "./closures";
import { flightFixture, trackedFlight } from "./flights";
import assignments from "./frankfurt-departure-assignments.json";
import briefing from "./frankfurt-new-york-nat-briefing.json";
import loadsheets from "./frankfurt-new-york-nat-loadsheets.json";
import manifest from "./frankfurt-new-york-nat-manifest.json";
import seatMap from "./frankfurt-new-york-nat-seat-map.json";
import runways from "./frankfurt-runways.json";
import weather from "./frankfurt-weather.json";
import { etopsAirport, routeBriefingState } from "./routes";

export const natBriefing = briefing as unknown as EtopsBriefing;
export const natManifest = manifest as unknown as ManifestPassenger[];
export const natSeatMap = seatMap as unknown as CabinSeatMap;

export const natSeatMapWithoutPositions: CabinSeatMap = {
  ...natSeatMap,
  decks: natSeatMap.decks.map((deck) => ({
    ...deck,
    assets: { ...deck.assets, svg: null, seatRects: null },
    seats: deck.seats.map((seat) => ({
      ...seat,
      x: null,
      y: null,
      width: null,
      height: null,
      rotation: null,
      reversed: null,
      color: null,
    })),
  })),
};
export const frankfurtWeather = weather as unknown as AirportWeatherReport[];
export const frankfurtRunways = runways as unknown as Runway[];
export const natLoadsheets = latestLoadsheets(
  (loadsheets as unknown as ApiFlightLoadsheetResponse[]).map(parseFlightLoadsheet),
);

const REPORTED_ON_BOARD = [35_050, 32_310, 27_780, 23_580, 19_550, 18_160];

export const natAirports = new Map(
  [
    etopsAirport("2f1c5a84-6d3b-4e77-9a12-8c5b3e9d4f60", "EINN", "SNN", "Shannon", Continent.Europe, 52.7019, -8.9248),
    etopsAirport(
      "8b47e2d1-3f96-4c58-b0a7-6d2e9f1c4a83",
      "CYQX",
      "YQX",
      "Gander",
      Continent.NorthAmerica,
      48.9369,
      -54.5681,
    ),
    etopsAirport("c39d6f52-84a1-4b73-9e6c-1f8a3d7b5e29", "EIKN", "NOC", "Knock", Continent.Europe, 53.9103, -8.8185),
    etopsAirport(
      "a7d3e9c1-5b2f-4e68-9c14-3f8b6d2a7e01",
      "KBOS",
      "BOS",
      "Boston Logan",
      Continent.NorthAmerica,
      42.3643,
      -71.0052,
    ),
    etopsAirport(
      "d4b8f2a6-1c9e-4b37-8a5d-7e2c9f3b6a14",
      "KPHL",
      "PHL",
      "Philadelphia",
      Continent.NorthAmerica,
      39.8719,
      -75.2411,
    ),
  ].map((airport) => [airport.id, airport]),
);
const MINUTE = 60_000;

export const natCaptain: Pilot = {
  id: "e0370973-b095-4180-8bf0-ab96e224bcd2",
  name: "Rick Doe",
  pilotLicenseId: "ATPL-DE-0482",
  totalFlightTime: 6120,
};

export function natFlight(status = FlightStatus.InCruise): Flight {
  return flightFixture({ route: "nat", status });
}

export function takeoffOf(flight: Flight): Date {
  return flight.timesheet.actual?.takeoffTime ?? flight.timesheet.scheduled.takeoffTime;
}

export function natBriefingWithReports(takeoffTime: Date, count: number): EtopsBriefing {
  const copy = structuredClone(natBriefing);
  const reported = oceanicFixes(copy.route.fixes, copy.oceanicCrossing).slice(0, count);

  reported.forEach((fix, index) => {
    fix.fuelReport = {
      actualOnBoard: REPORTED_ON_BOARD[index],
      reportedAt: new Date(takeoffTime.getTime() + fix.elapsedSeconds * 1000 + MINUTE).toISOString(),
    };
  });

  return copy;
}

export function natRouteState(flight: Flight, reports = 0): RouteBriefingState {
  const takeoffTime = flight.status === FlightStatus.InCruise ? takeoffOf(flight) : null;
  const plan = takeoffTime === null ? natBriefing : natBriefingWithReports(takeoffTime, reports);

  return {
    ...routeBriefingState(plan, natAirports),
    takeoffTime,
    canReportFuel: flight.status === FlightStatus.InCruise,
    reportFixFuel: fn(async () => {}),
  };
}

export function natTrackedFlight(flight: Flight): TrackedFlightContextType {
  return { ...trackedFlight(flight), loadsheets: natLoadsheets };
}

/** The flight page on a view: the flight's own by default. */
export function openView(
  flight: Flight,
  view: TrackingView | null = null,
  document: BriefingDocument | null = null,
): TrackingViewState {
  const current = currentTrackingView(flight.status, NO_ROUTE_MILESTONES, true, new Date());

  return {
    view: view ?? current,
    current,
    offered: offeredTrackingViews(true),
    document,
    pathTo: (next) => trackFlightPath(flight.id, next),
  };
}

export const natApi: ServiceStubs = {
  airportService: {
    fetchWeather: async (airportId: string) => (airportId === natFlight().departureAirport.id ? frankfurtWeather : []),
    fetchClosures: async () => notamClosures(null),
  },
  flightService: {
    fetchManifestByFlightId: async (flightId: string) => ({
      flightId,
      cabinLayout: "lh-74h",
      cabinLayoutRevision: 1,
      regeneratedAt: null,
      revision: 1,
      passengerCount: natManifest.length,
      passengersByCabin: {},
      passengers: natManifest,
    }),
    fetchCrewByFlightId: async () => [],
  },
  cabinLayoutService: {
    fetchSeatMap: async () => natSeatMap,
  },
  runwayService: {
    fetchById: async () => assignments.runway as never,
    fetchAll: async (airportId: string) =>
      (airportId === natFlight().departureAirport.id ? frankfurtRunways : []) as never,
  },
  parkingPositionService: {
    fetchById: async () => assignments.parkingPosition as never,
  },
  terminalService: {
    fetchAll: async () => assignments.terminals as never,
  },
};
