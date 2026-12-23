import type { LatLngTuple } from "leaflet";
import { type Airport, Continent, DataQuality } from "~/features/airport/model/airport.model";
import type { AirportBuilding, ControlTower } from "~/features/airport/model/airportBuilding.model";
import { apronNames } from "~/features/airport/model/calculation/airportNames.calculation";
import { detectDeicingPads } from "~/features/airport/model/calculation/deicingPads.calculation";
import type { MappedApron } from "~/features/airport/model/deicingPad.model";
import type { ConstructionSite } from "~/features/airport/model/constructionSite.model";
import type { JetBridge } from "~/features/airport/model/jetBridge.model";
import type { Navaid } from "~/features/airport/model/navaid.model";
import type { Windsock } from "~/features/airport/model/windsock.model";
import type { Gate } from "~/features/gate";
import type { ParkingPosition } from "~/features/parking-position";
import type { Runway } from "~/features/runway";
import type { ApproachLight } from "~/features/runway/model/approachLight.model";
import { computeRunwayPlate } from "~/features/runway/model/calculation/runwayMarkings.calculation";
import { computeRunwayRibbons } from "~/features/runway/model/calculation/runwayPairs.calculation";
import type { Stopway } from "~/features/runway/model/stopway.model";
import type { Papi } from "~/features/runway/model/papi.model";
import { joinStandLines, placeStandsAtLineEnds } from "~/features/taxiway/model/calculation/standLines.calculation";
import { gateNames, standNames } from "~/features/taxiway/model/calculation/standNames.calculation";
import { smoothTaxiways } from "~/features/taxiway/model/calculation/taxiwaySmoothing.calculation";
import type { HoldingPoint, Taxiway } from "~/features/taxiway/model/taxiway.model";
import { terminalNames } from "~/features/terminal/model/calculation/terminalNames.calculation";
import type { Terminal } from "~/features/terminal";
import epwa from "./epwa.json";
import epwaPavement from "./epwa-pavement.json";

export type AirportCode = "EPWA" | "EDDF" | "VHHH";
type RawAirport = Pick<Airport, "shape"> & { runways: Runway[]; terminals: Terminal[]; parkingPositions: ParkingPosition[]; gates: Gate[] };
type RawChart = {
  airport: RawAirport;
  productionRunways: Runway[];
  taxiways: Taxiway[];
  aprons: MappedApron[];
  buildings: AirportBuilding[];
  towers: ControlTower[];
  mappedTerminals: Terminal[];
  jetBridges: JetBridge[];
  stopways: Stopway[];
  navaids: Navaid[];
  construction: ConstructionSite[];
  standLines: Taxiway[];
  holdingPoints: HoldingPoint[];
  papis: Papi[];
  windsocks: Windsock[];
  approachLights: ApproachLight[];
};
type Described = { airport: Omit<Airport, "shape">; center: LatLngTuple; zoom: number; corrections: string };

export const AIRPORTS: { code: AirportCode; label: string }[] = [
  { code: "EPWA", label: "Warsaw EPWA" },
  { code: "EDDF", label: "Frankfurt EDDF" },
  { code: "VHHH", label: "Hong Kong VHHH" },
];

const DESCRIBED: Record<AirportCode, Described> = {
  EPWA: {
    airport: {
      id: "epwa", icaoCode: "EPWA", iataCode: "WAW", name: "Warsaw Chopin", city: { id: "waw", name: "Warsaw" },
      country: { code: "PL", name: "Poland" }, timezone: "Europe/Warsaw", continent: Continent.Europe,
      dataQuality: DataQuality.Flagship, location: { latitude: 52.1657, longitude: 20.9671 },
    },
    center: [52.1668, 20.9655],
    zoom: 15,
    corrections: "Own layer corrects two displaced thresholds and takes each stand from its line in OpenStreetMap; the other two views show what production holds.",
  },
  EDDF: {
    airport: {
      id: "eddf", icaoCode: "EDDF", iataCode: "FRA", name: "Frankfurt Rhein/Main", city: { id: "fra", name: "Frankfurt" },
      country: { code: "DE", name: "Germany" }, timezone: "Europe/Berlin", continent: Continent.Europe,
      dataQuality: DataQuality.Flagship, location: { latitude: 50.0333, longitude: 8.5706 },
    },
    center: [50.0405, 8.5615],
    zoom: 14,
    corrections: "Own layer takes each stand from its line in OpenStreetMap and turns runway 18 to its mapped heading; the other two views show what production holds.",
  },
  VHHH: {
    airport: {
      id: "vhhh", icaoCode: "VHHH", iataCode: "HKG", name: "Hong Kong Intl", city: { id: "hkg", name: "Hong Kong" },
      country: { code: "HK", name: "Hong Kong" }, timezone: "Asia/Hong_Kong", continent: Continent.Asia,
      dataQuality: DataQuality.Flagship, location: { latitude: 22.311, longitude: 113.9239 },
    },
    center: [22.3125, 113.918],
    zoom: 14,
    corrections: "Own layer adds the runway before four displaced thresholds and takes each stand from its line in OpenStreetMap; the other two views show what production holds.",
  },
};

const METERS_PER_DEGREE = 111_195;
const kilometers = (ways: Taxiway[]) =>
  (ways.reduce((sum, { path }) => sum + path.slice(1).reduce((length, to, index) => {
    const from = path[index];
    return length + Math.hypot((to[1] - from[1]) * Math.cos((to[0] * Math.PI) / 180), to[0] - from[0]) * METERS_PER_DEGREE;
  }, 0), 0) / 1000).toFixed(1);

function buildChart(code: AirportCode, raw: RawChart, pavement: LatLngTuple[][]) {
  const { airport } = raw;
  const taxiways = raw.taxiways.filter(({ disused }) => !disused);
  const smoothedTaxiways = smoothTaxiways(taxiways);
  const standLines = joinStandLines(raw.standLines, taxiways);
  const smoothedStandLines = joinStandLines(smoothTaxiways(raw.standLines), smoothedTaxiways);
  const placedStands = placeStandsAtLineEnds(airport.parkingPositions, standLines);
  const deicingPads = detectDeicingPads(raw.aprons);
  const drawnTerminals = [...airport.terminals, ...raw.mappedTerminals];
  const apronLabels = apronNames(
    raw.aprons, deicingPads, taxiways,
    drawnTerminals.flatMap(({ shape }) => (shape ? [shape.map(({ latitude, longitude }): LatLngTuple => [latitude, longitude])] : [])),
  );
  const named = taxiways.filter(({ ref }) => ref !== null);
  return {
    ...raw,
    ...DESCRIBED[code],
    code,
    taxiways,
    disusedTaxiways: raw.taxiways.filter(({ disused }) => disused),
    onewayTaxiways: smoothedTaxiways.filter(({ oneway }) => oneway),
    hasLimits: taxiways.some(({ maxSpan }) => maxSpan !== undefined),
    ilsThresholds: computeRunwayRibbons(airport.runways)
      .flatMap((ribbon) => computeRunwayPlate(ribbon).thresholds)
      .filter(({ designator }) => raw.navaids.some(({ kind, runway }) => kind === "localizer" && runway === designator))
      .sort((a, b) => a.designator.localeCompare(b.designator)),
    beacons: raw.navaids.flatMap(({ id, kind, code: ident, position }) =>
      kind === "localizer" || kind === "glideslope" ? [] : [{ id: `navaid-${id}`, name: ident ?? "VOR", position, alternatives: [] }],
    ),
    airport: { ...DESCRIBED[code].airport, shape: airport.shape } as Airport,
    runways: airport.runways,
    terminals: airport.terminals,
    drawnTerminals,
    terminalNames: terminalNames(drawnTerminals),
    stands: airport.parkingPositions,
    gates: airport.gates,
    gateNames: gateNames(airport.gates),
    smoothedTaxiways,
    standLines,
    smoothedStandLines,
    standNames: standNames(placedStands, standLines),
    smoothedStandNames: standNames(placedStands, smoothedStandLines),
    deicingPads,
    apronNames: apronLabels,
    reservedApronNames: apronLabels.map(({ key, ref, position, clearance }) => ({
      id: key,
      name: ref,
      position,
      alternatives: [],
      clearance,
    })),
    aprons: raw.aprons.map(({ path }) => path),
    pavement,
    outline: (airport.shape ?? []).map(({ latitude, longitude }): LatLngTuple => [latitude, longitude]),
    runwayStrips: computeRunwayRibbons(airport.runways).map(({ centerline: [from, to], ends }) => ({ from, to, width: ends[0].width })),
    refs: [...new Set(named.flatMap(({ ref }) => (ref === null ? [] : [ref])))].sort((a, b) => a.localeCompare(b, "en", { numeric: true })),
    totalKilometers: kilometers(taxiways),
    namedKilometers: kilometers(named),
    unnamedPieces: taxiways.length - named.length,
  };
}

export type AirportChart = ReturnType<typeof buildChart>;
const loadJson = (file: string) => fetch(file).then((response) => response.json());

export const warsaw = buildChart("EPWA", epwa as unknown as RawChart, epwaPavement as unknown as LatLngTuple[][]);
const loaded: Partial<Record<AirportCode, Promise<AirportChart>>> = { EPWA: Promise.resolve(warsaw) };

export function loadChart(code: AirportCode): Promise<AirportChart> {
  const file = `./${code.toLowerCase()}`;
  const chart =
    loaded[code] ??
    Promise.all([loadJson(`${file}.json`), loadJson(`${file}-pavement.json`)]).then(([raw, pavement]) => buildChart(code, raw, pavement));
  loaded[code] = chart;
  return chart;
}
