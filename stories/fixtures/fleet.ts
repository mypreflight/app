import { type Aircraft, type AircraftAirport, AircraftState } from "~/features/aircraft/model/aircraft.model";
import {
  type Airframe,
  AirframeServiceType,
  PerformanceCode,
  SpeedUnit,
  WeightCategory,
} from "~/features/airframe/model/airframe.model";
import { type Airport, Continent, WeatherSource } from "~/features/airport/model/airport.model";
import {
  type CabinLayout,
  type CabinLayoutSuggestion,
  LayoutMatch,
} from "~/features/cabin-layout/model/cabinLayout.model";
import {
  CompartmentLoading,
  CompartmentName,
  DoorSide,
  type HoldCompartment,
  type HoldDeck,
  HoldDeckName,
  type HoldPosition,
  type HoldVariant,
  PositionSide,
  UldBase,
  UldContour,
} from "~/features/cargo-hold/model/cargoHold.model";
import { Alliance, type Operator, OperatorServiceType, OperatorType } from "~/features/operator/model/operator.model";
import { Rotation, RotationStatus } from "~/features/rotation/model/rotation.model";
import type { LegAirportResponse, RotationLegResponse } from "~/features/rotation/request";
import { type User, UserRole } from "~/features/user/model/user.model";
import bostonPhiladelphia from "./boston-philadelphia.json";
import { frankfurt } from "./frankfurt";

export const americanAirlines: Operator = {
  id: "1f630d38-ad24-47cc-950b-3783e71bbd10",
  icaoCode: "AAL",
  iataCode: "AA",
  shortName: "American Airlines",
  fullName: "American Airlines, Inc.",
  callsign: "AMERICAN",
  hubs: ["DFW", "CLT", "ORD", "PHL", "JFK"],
  fleetSize: 2,
  fleetTypes: ["A321", "B77W"],
  avgFleetAge: 11.4,
  logoUrl: null,
  backgroundUrl: null,
  type: OperatorType.Legacy,
  serviceType: OperatorServiceType.Passenger,
  continent: Continent.NorthAmerica,
  alliance: Alliance.Oneworld,
};

export const [boston, philadelphia, newYork] = bostonPhiladelphia.airports.map(
  (airport) => airport as unknown as Airport,
);

export const fleetAirports: Airport[] = [boston, philadelphia, newYork, frankfurt];

function aircraftAirport({ id, iataCode, name, city, country, location }: Airport): AircraftAirport {
  return { id, iataCode, name, city, country, location };
}

export const boeing777300er: Airframe = {
  type: "B77W",
  iataType: "77W",
  name: "Boeing 777-300ER",
  cruiseSpeed: { value: 0.84, unit: SpeedUnit.Mach },
  serviceCeiling: 43000,
  performanceCode: PerformanceCode.D,
  weightCategory: WeightCategory.Heavy,
  serviceType: AirframeServiceType.Passenger,
};

export const boeing777200er: Airframe = {
  ...boeing777300er,
  type: "B772",
  iataType: "772",
  name: "Boeing 777-200ER",
};

export const airbusA321: Airframe = {
  type: "A321",
  iataType: "321",
  name: "Airbus A321-200",
  cruiseSpeed: { value: 0.78, unit: SpeedUnit.Mach },
  serviceCeiling: 39000,
  performanceCode: PerformanceCode.C,
  weightCategory: WeightCategory.Medium,
  serviceType: AirframeServiceType.Passenger,
};

export const fleetAirframes: Airframe[] = [airbusA321, boeing777200er, boeing777300er];

export const n724an: Aircraft = {
  id: "8694eb6d-83e4-4f24-8a72-b67523b4d6bf",
  airframe: boeing777300er,
  registration: "N724AN",
  selcal: "AB-DG",
  livery: "Heritage TWA (2019)",
  currentState: AircraftState.Idle,
  baseAirport: aircraftAirport(newYork),
  etopsThresholdMinutes: 180,
  lastAirport: aircraftAirport(philadelphia),
  lastAirportUpdatedAt: "2026-12-14T19:42:00.000Z",
  lastParkingPosition: null,
  cabinLayout: {
    id: "aa-77w",
    airlineIata: "AA",
    aircraftIata: "77W",
    variant: null,
    revision: 1,
    retired: false,
    mismatched: false,
  },
  holdVariant: null,
  isConfirmed: true,
};

export const n117nn: Aircraft = {
  id: "4b0d9f3e-7a61-4c28-9e15-2d8c6f1a0b73",
  airframe: airbusA321,
  registration: "N117NN",
  selcal: null,
  livery: "American Airlines 2026",
  currentState: AircraftState.Idle,
  baseAirport: null,
  etopsThresholdMinutes: null,
  lastAirport: aircraftAirport(boston),
  lastAirportUpdatedAt: "2026-12-13T08:15:00.000Z",
  lastParkingPosition: null,
  cabinLayout: null,
  holdVariant: null,
  isConfirmed: false,
};

function catalogued(
  id: string,
  airlineIata: string,
  aircraftIata: string,
  variant: string | null = null,
  retiredAt: string | null = null,
): CabinLayout {
  return {
    id,
    airlineIata,
    aircraftIata,
    variant,
    sourceSlugs: [id],
    firstSeenAt: "2026-08-01T09:00:00.000Z",
    retiredAt,
  };
}

export const aa77w = catalogued("aa-77w", "AA", "77W");
export const aa77wVariant2 = catalogued("aa-77w-2", "AA", "77W", "2");
export const aa321 = catalogued("aa-321", "AA", "321");
export const aa772 = catalogued("aa-772", "AA", "772", null, "2026-10-02T09:00:00.000Z");
export const cx77w = catalogued("cx-77w", "CX", "77W");
export const kl77w = catalogued("kl-77w", "KL", "77W");

export const n724anSuggestions: CabinLayoutSuggestion[] = [
  { ...aa77w, match: LayoutMatch.Exact },
  { ...aa77wVariant2, match: LayoutMatch.Exact },
  { ...aa321, match: LayoutMatch.Airline },
  { ...aa772, match: LayoutMatch.Airline },
  { ...cx77w, match: LayoutMatch.AircraftType },
  { ...kl77w, match: LayoutMatch.AircraftType },
];

type PositionGrid = {
  rows: number;
  sides: PositionSide[];
  bases: UldBase[];
  contours: UldContour[];
  maxWeightKg: number;
};

type CompartmentSpec = Omit<HoldCompartment, "positions"> & { grid?: PositionGrid };

function lowerDeck(compartments: CompartmentSpec[]): HoldDeck {
  return {
    deck: HoldDeckName.Lower,
    compartments: compartments.map(({ grid, ...compartment }) => ({
      ...compartment,
      positions: grid ? gridPositions(compartment.number, grid) : [],
    })),
  };
}

function gridPositions(compartment: number, grid: PositionGrid): HoldPosition[] {
  return Array.from({ length: grid.rows }, (_, index) => index + 1).flatMap((row) =>
    grid.sides.map((side) => ({
      deck: HoldDeckName.Lower,
      compartment,
      row,
      side,
      acceptedBases: grid.bases,
      acceptedContours: grid.contours,
      maxWeightKg: grid.maxWeightKg,
    })),
  );
}

function compartment(
  number: number,
  name: CompartmentName,
  maxWeightKg: number,
  volumeM3: number,
  grid?: PositionGrid,
): CompartmentSpec {
  const heated = name !== CompartmentName.Forward;

  return {
    number,
    name,
    loading: grid ? CompartmentLoading.Uld : CompartmentLoading.Loose,
    maxWeightKg,
    volumeM3,
    heated,
    ventilated: heated,
    doorSide: DoorSide.Right,
    grid,
  };
}

const LD3_FORWARD: PositionGrid = {
  rows: 6,
  sides: [PositionSide.Left, PositionSide.Right],
  bases: [UldBase.K],
  contours: [UldContour.E, UldContour.H, UldContour.N],
  maxWeightKg: 1588,
};

const LD3_AFT: PositionGrid = { ...LD3_FORWARD, rows: 5 };

const PALLET_FORWARD: PositionGrid = {
  rows: 4,
  sides: [PositionSide.Full],
  bases: [UldBase.A, UldBase.M],
  contours: [UldContour.G, UldContour.C, UldContour.P],
  maxWeightKg: 6800,
};

const LD3_45: PositionGrid = {
  rows: 4,
  sides: [PositionSide.Full],
  bases: [UldBase.K],
  contours: [UldContour.H],
  maxWeightKg: 1134,
};

export const b77wHoldVariants: HoldVariant[] = [
  {
    id: "b77w-ld3",
    isDefault: true,
    decks: [
      lowerDeck([
        compartment(1, CompartmentName.Forward, 19056, 51.6, LD3_FORWARD),
        compartment(2, CompartmentName.Forward, 19056, 51.6, LD3_FORWARD),
        compartment(3, CompartmentName.Aft, 15880, 43, LD3_AFT),
        compartment(4, CompartmentName.Aft, 15880, 43, LD3_AFT),
        compartment(5, CompartmentName.Bulk, 2170, 12.4),
      ]),
    ],
  },
  {
    id: "b77w-mixed",
    isDefault: false,
    decks: [
      lowerDeck([
        compartment(1, CompartmentName.Forward, 27200, 51.6, PALLET_FORWARD),
        compartment(2, CompartmentName.Forward, 27200, 51.6, PALLET_FORWARD),
        compartment(3, CompartmentName.Aft, 15880, 43, LD3_AFT),
        compartment(4, CompartmentName.Aft, 15880, 43, LD3_AFT),
        compartment(5, CompartmentName.Bulk, 2170, 12.4),
      ]),
    ],
  },
];

export const a321HoldVariants: HoldVariant[] = [
  {
    id: "a321-bulk",
    isDefault: true,
    decks: [
      lowerDeck([
        compartment(1, CompartmentName.Forward, 3710, 21.2),
        compartment(3, CompartmentName.Aft, 3238, 18.5),
        compartment(4, CompartmentName.Aft, 1400, 8),
        compartment(5, CompartmentName.Bulk, 700, 4),
      ]),
    ],
  },
  {
    id: "a321-cls",
    isDefault: false,
    decks: [
      lowerDeck([
        compartment(1, CompartmentName.Forward, 4536, 21.2, LD3_45),
        compartment(3, CompartmentName.Aft, 6804, 18.5, { ...LD3_45, rows: 6 }),
        compartment(4, CompartmentName.Aft, 1400, 8),
        compartment(5, CompartmentName.Bulk, 700, 4),
      ]),
    ],
  },
];

function pilot(id: string, name: string, email: string, pilotLicenseId: string): User {
  return {
    id,
    name,
    email,
    role: UserRole.CabinCrew,
    currentFlightId: "",
    pilotLicenseId,
    simbriefUserId: null,
    emails: [{ email, isConfirmed: true, active: true }],
    identities: { google: { linked: false }, discord: { linked: false } },
    defaultWeatherSource: WeatherSource.AviationWeatherGov,
    defaultAtisSource: WeatherSource.SayIntentions,
  };
}

export const alanDoe = pilot("725f5df2-0c78-4fe8-89a2-52566c89cf7f", "Alan Doe", "alan.doe@example.com", "UK-34560");

export const michaelDoe = pilot(
  "629be07f-5e65-429a-9d69-d34b99185f50",
  "Michael Doe",
  "michael.doe@example.com",
  "UK-98540",
);

function legAirport({ id, iataCode, icaoCode, name }: Airport): LegAirportResponse {
  return { id, iataCode, icaoCode, name };
}

export const shuttleLegs: RotationLegResponse[] = [
  {
    id: "5d2f0c1e-8b3a-4f67-9c21-7e4a6b0d3f12",
    flightNumber: "AA4912",
    departure: legAirport(boston),
    arrival: legAirport(philadelphia),
    offBlockTime: "2026-12-16T13:00:00.000Z",
    onBlockTime: "2026-12-16T14:25:00.000Z",
    blockTime: 85,
    flight: null,
  },
  {
    id: "a7c3e915-2d4b-4e80-b6f1-0c9d8e7a5b34",
    flightNumber: "AA4913",
    departure: legAirport(philadelphia),
    arrival: legAirport(newYork),
    offBlockTime: "2026-12-16T15:30:00.000Z",
    onBlockTime: "2026-12-16T16:45:00.000Z",
    blockTime: 75,
    flight: null,
  },
  {
    id: "e4b8a2d6-91f3-4c5e-8a07-3d6f2b1c9e58",
    flightNumber: "AA4914",
    departure: legAirport(newYork),
    arrival: legAirport(boston),
    offBlockTime: "2026-12-16T18:00:00.000Z",
    onBlockTime: "2026-12-16T19:20:00.000Z",
    blockTime: 80,
    flight: null,
  },
];

export const SHUTTLE_ROTATION_ID = "b1e5c7d2-6f84-4a39-a0d2-5c8e1f7b3a96";

type RotationFixtureOptions = {
  status?: RotationStatus;
  legs?: RotationLegResponse[];
};

export function rotationFixture({
  status = RotationStatus.Draft,
  legs = shuttleLegs,
}: RotationFixtureOptions = {}): Rotation {
  return new Rotation({
    id: SHUTTLE_ROTATION_ID,
    name: "BOS-PHL-JFK-BOS 2026-12-16",
    operatorId: americanAirlines.id,
    pilotId: alanDoe.id,
    status,
    createdBy: { id: "721ab705-8608-4386-86b4-2f391a3655a7", name: "Alice Doe" },
    updatedBy: null,
    canceledBy: null,
    cancellationReason: null,
    legs,
    createdAt: "2026-12-14T09:00:00.000Z",
    updatedAt: null,
    canceledAt: null,
  });
}
