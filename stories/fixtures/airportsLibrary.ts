import type { PinnedAirport } from "~/features/airport/hooks/usePinnedAirports";
import type { Airport } from "~/features/airport/model/airport.model";
import type { DiagramRunway } from "~/features/airport/model/airportDiagram.model";
import { LibraryFlightRole, type LibraryPlace } from "~/features/airport/model/airportLibrary.model";
import { anchorAt } from "~/features/airport/model/calculation/nearestAnchor.calculation";
import type { NearestAirport, NearestAnchor } from "~/features/airport/model/nearestAirport.model";
import { FlightStatus } from "~/features/flight/model/flight.model";
import type { ParkingPosition } from "~/features/parking-position";
import type { Runway } from "~/features/runway";
import { SurfaceType } from "~/features/runway/model/runway.model";
import type { Coordinates } from "~/shared/models/coordinates";
import { flightFixture } from "./flights";
import { frankfurt, frankfurtRunwayList, frankfurtStand } from "./frankfurt";
import midAtlantic from "./mid-atlantic-nearest.json";
import newYork from "./new-york-nearest.json";

export const nearestToNewYork = newYork as unknown as NearestAirport[];

export const nearestToMidAtlantic = midAtlantic as unknown as NearestAirport[];

function byIcao(icaoCode: string): NearestAirport {
  const airport = [...nearestToNewYork, ...nearestToMidAtlantic].find((candidate) => candidate.icaoCode === icaoCode);
  if (!airport) throw new Error(`No ${icaoCode} in the nearest airport fixtures`);
  return airport;
}

function asAirport({ distanceNm: _distance, runways: _runways, ...airport }: NearestAirport): Airport {
  return airport;
}

export const kennedy = byIcao("KJFK");

export const philadelphia = byIcao("KPHL");

export const gander = byIcao("CYQX");

export const orly = byIcao("LFPO");

export const libraryAirports: Airport[] = [
  frankfurt,
  ...[...nearestToNewYork, ...nearestToMidAtlantic]
    .filter((airport, index, all) => all.findIndex(({ id }) => id === airport.id) === index)
    .map(asAirport),
].sort((left, right) => left.name.localeCompare(right.name));

export const atNewYork: NearestAnchor = anchorAt(kennedy);

export const overTheAtlantic: NearestAnchor = { point: { latitude: 51.43, longitude: -47.28 }, airport: null };

const RUNWAYS = new Map<string, Runway[]>([
  [frankfurt.id, frankfurtRunwayList],
  ...[...nearestToNewYork, ...nearestToMidAtlantic].map(({ id, runways }): [string, Runway[]] => [id, runways]),
]);

const STANDS = new Map<string, number>([
  [frankfurt.id, 214],
  [kennedy.id, 128],
  [philadelphia.id, 86],
]);

export function runwaysOf(airportId: string): Promise<Runway[]> {
  return Promise.resolve(RUNWAYS.get(airportId) ?? []);
}

export function standsOf(airportId: string): Promise<ParkingPosition[]> {
  return Promise.resolve(Array.from({ length: STANDS.get(airportId) ?? 0 }, () => frankfurtStand));
}

export function nearestTo(point: Coordinates): Promise<NearestAirport[]> {
  return Promise.resolve(point.latitude === overTheAtlantic.point.latitude ? nearestToMidAtlantic : nearestToNewYork);
}

export function pinnedSnapshot(airport: Airport): PinnedAirport {
  return {
    id: airport.id,
    iataCode: airport.iataCode,
    icaoCode: airport.icaoCode,
    name: airport.name,
    city: airport.city,
    country: airport.country,
    shape: airport.shape,
  };
}

export function betweenFlightsAtNewYork(): LibraryPlace {
  return {
    anchor: atNewYork,
    locating: false,
    flight: flightFixture({ route: "polar", status: FlightStatus.Ready }),
    flightRole: LibraryFlightRole.Next,
    loadingFlight: false,
    groundSince: new Date(Date.now() - 4.6 * 60 * 60 * 1000),
    skyTimezone: kennedy.timezone,
  };
}

export function cruisingOverTheAtlantic(): LibraryPlace {
  const flight = flightFixture({ route: "longHaul", status: FlightStatus.InCruise });

  return {
    anchor: overTheAtlantic,
    locating: false,
    flight,
    flightRole: LibraryFlightRole.Current,
    loadingFlight: false,
    groundSince: null,
    skyTimezone: flight.destinationAirport.timezone,
  };
}

function kennedyRunway(designator: string): Runway {
  const runway = kennedy.runways.find((candidate) => candidate.designator === designator);
  if (!runway) throw new Error(`No runway ${designator} at JFK`);
  return runway;
}

export const grassStrip: DiagramRunway[] = [
  { ...kennedyRunway("04L"), surfaceType: SurfaceType.Grass },
  { ...kennedyRunway("22R"), surfaceType: SurfaceType.Grass },
];

export const runwayWithoutWidth: DiagramRunway[] = [
  { ...kennedyRunway("13R"), width: 0 },
  { ...kennedyRunway("31L"), width: 0 },
];

export const singleEndedRunway: DiagramRunway[] = [kennedyRunway("13R")];
