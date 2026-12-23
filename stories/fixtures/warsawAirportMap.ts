import type { Airport } from "~/features/airport/model/airport.model";
import type { AirportRecords } from "~/features/airport-map/model/airportMap.model";
import { toAirportMap } from "~/features/airport-map/model/mapper/airportMap.mapper";
import type { GroundDetail } from "~/features/ground-detail/model/groundDetail.model";
import layout from "./warsaw-airport-map.json";

export const warsawAirport = layout.airport as unknown as Airport;

export const warsawRecords = {
  runways: layout.runways,
  terminals: layout.terminals,
  parkingPositions: layout.parkingPositions,
  gates: layout.gates,
} as unknown as AirportRecords;

const ground = layout.ground as unknown as GroundDetail;

export const warsawMap = toAirportMap(ground, warsawRecords);

export const warsawTaxiwaysOnlyMap = toAirportMap(
  {
    taxiways: ground.taxiways,
    holdingPoints: [],
    standLines: [],
    aprons: [],
    buildings: [],
    jetBridges: [],
    controlTowers: [],
    approachLights: [],
    papis: [],
    windsocks: [],
    stopways: [],
    navaids: [],
    construction: [],
  },
  warsawRecords,
);
