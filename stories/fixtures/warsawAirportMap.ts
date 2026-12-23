import type { Airport } from "~/features/airport/model/airport.model";
import type { AirportRecords } from "~/features/airport-map/model/airportMap.model";
import { toAirportMap } from "~/features/airport-map/model/mapper/airportMap.mapper";
import type { GroundDetail, GroundPosition } from "~/features/ground-detail/model/groundDetail.model";
import layout from "./warsaw-airport-map.json";

export const warsawAirport = layout.airport as unknown as Airport;

export const warsawRecords = {
  runways: layout.runways,
  terminals: layout.terminals,
  parkingPositions: layout.parkingPositions,
  gates: layout.gates,
} as unknown as AirportRecords;

export const warsawGround = layout.ground as unknown as GroundDetail;

export const warsawMap = toAirportMap(warsawGround, warsawRecords);

export const warsawTaxiwaysOnlyMap = toAirportMap(
  {
    taxiways: warsawGround.taxiways,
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

const [unrecordedTerminal, ...recordedTerminals] = warsawRecords.terminals;

/** Warsaw with its first terminal known only as a building, the way one without a name or a stand is imported. */
export const warsawTerminalBuildingRecords: AirportRecords = { ...warsawRecords, terminals: recordedTerminals };

export const warsawTerminalBuildingMap = toAirportMap(
  {
    ...warsawGround,
    buildings: [
      ...warsawGround.buildings,
      {
        id: "way/1",
        name: null,
        type: "terminal",
        outlines: [
          (unrecordedTerminal.shape ?? []).map(({ latitude, longitude }): GroundPosition => [longitude, latitude]),
        ],
      },
    ],
  },
  warsawTerminalBuildingRecords,
);
