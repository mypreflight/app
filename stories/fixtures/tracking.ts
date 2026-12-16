import { CabinClass, type CabinSeatMap } from "~/features/cabin-layout/model/cabinLayout.model";
import { type Flight, FlightStatus } from "~/features/flight";
import { type CabinCapacity, capacityOf } from "~/features/flight/hooks/useCabinCapacity";
import type { FlightLoadsheet, Loadsheet } from "~/features/flight/model/flight.model";
import type { FlightNotoc } from "~/features/notoc/model/notoc.model";
import type { ServiceStubs } from "../support/api";
import { natApi, natFlight, natLoadsheets, natSeatMap } from "./briefing";
import { flightFixture } from "./flights";
import freighterNotoc from "./freighter-notoc.json";
import passengerNotoc from "./passenger-notoc.json";

const MINUTE = 60_000;

export const CAPTAIN = {
  id: "e0370973-b095-4180-8bf0-ab96e224bcd2",
  name: "Rick Doe",
  pilotLicenseId: "DE.FCL.0042-ATPL",
  totalFlightTime: 0,
};

export const OPERATIONS_ID = "721ab705-8608-4386-86b4-2f391a3655a7";

export function boardingFlight(status = FlightStatus.BoardingStarted): Flight {
  const flight = natFlight(status);
  flight.pilot = CAPTAIN;
  return flight;
}

export const natCabin: CabinCapacity = capacityOf("lh-74h", natSeatMap);

export const natCabinSplit = {
  [CabinClass.First]: 8,
  [CabinClass.Business]: 76,
  [CabinClass.PremiumEconomy]: 32,
  [CabinClass.Economy]: 232,
};

export const operationsLoadsheet: FlightLoadsheet = {
  ...(natLoadsheets.preliminary as FlightLoadsheet),
  revision: 3,
  issuedById: OPERATIONS_ID,
  issuedAt: new Date(Date.now() - 25 * MINUTE),
  passengersByCabin: natCabinSplit,
};

export const loadsheetWithoutCabinSplit: FlightLoadsheet = { ...operationsLoadsheet, passengersByCabin: null };

export function loadsheetAsIssued(changes: Partial<Loadsheet> = {}): Loadsheet {
  return {
    flightCrew: { pilots: 2, reliefPilots: 1, cabinCrew: 12 },
    passengers: 348,
    passengersByCabin: natCabinSplit,
    cargo: 8.004,
    payload: 35.844,
    zeroFuelWeight: 204.435,
    blockFuel: 51.655,
    fuel: {
      block: 51.655,
      taxi: 0.8,
      trip: 42.77,
      alternate: 3.546,
      reserve: 2.4,
      contingencyType: "5%",
      contingencyAmount: 2.139,
      mel: 0,
      atc: 0,
      wxx: 0,
      extra: 0,
      tankering: 0,
      etops: 0,
      minTakeoff: 50.855,
      planTakeoff: 50.855,
      planLanding: 8.085,
      averageFuelFlow: 5.46,
      maxTanks: 0,
    },
    ...changes,
  };
}

export const smallerNatSeatMap: CabinSeatMap = {
  ...natSeatMap,
  totalSeats: 300,
  seatCounts: { [CabinClass.Business]: 48, [CabinClass.Economy]: 252, total: 300 },
};

export const natNotoc = {
  ...passengerNotoc,
  issuedAt: new Date(Date.now() - 40 * MINUTE).toISOString(),
  document: {
    ...passengerNotoc.document,
    header: {
      ...passengerNotoc.document.header,
      aircraftType: "A339",
      flightNumber: "LH82",
      operatorName: "Deutsche Lufthansa AG",
      stationOfLoading: "FRA",
      stationOfLoadingCity: "Frankfurt",
      aircraftRegistration: "D-AIMK",
    },
  },
} as unknown as FlightNotoc;

export function loadingFreighter(): Flight {
  const flight = flightFixture({ route: "longHaul", status: FlightStatus.BoardingStarted });
  flight.pilot = CAPTAIN;
  return flight;
}

export const freighterLoadsheet: FlightLoadsheet = {
  id: "9b2f6c1d-4e8a-4f37-a5d2-6c1e8b3f7a90",
  revision: 2,
  isFinal: false,
  issuedById: OPERATIONS_ID,
  issuedAt: new Date(Date.now() - 35 * MINUTE),
  finalisedAt: null,
  flightPlanRelease: null,
  flightCrew: { pilots: 2, reliefPilots: 0, cabinCrew: 0 },
  passengers: 1,
  passengersByCabin: null,
  cargo: 30.1,
  payload: 30.2,
  zeroFuelWeight: 112.6,
  blockFuel: 48.26,
  fuel: {
    block: 48.26,
    taxi: 0.5,
    trip: 41.2,
    alternate: 2.6,
    reserve: 1.9,
    contingencyType: "5%",
    contingencyAmount: 2.06,
    mel: 0,
    atc: 0,
    wxx: 0,
    extra: 0,
    tankering: 0,
    etops: 0,
    minTakeoff: 47.76,
    planTakeoff: 47.76,
    planLanding: 6.56,
    averageFuelFlow: 5.2,
    maxTanks: 0,
  },
};

export const aa2021Notoc = {
  ...freighterNotoc,
  issuedAt: new Date(Date.now() - 40 * MINUTE).toISOString(),
  document: {
    ...freighterNotoc.document,
    header: {
      ...freighterNotoc.document.header,
      aircraftType: "B762",
      flightNumber: "AA2021",
      operatorName: "American Airlines, Inc.",
      aircraftRegistration: "N767CX",
    },
  },
} as unknown as FlightNotoc;

export function finishBoardingApi(seatMap: CabinSeatMap = natSeatMap): ServiceStubs {
  return {
    flightService: natApi.flightService,
    cabinLayoutService: { fetchSeatMap: async () => seatMap },
    notocService: { fetchByFlightId: async () => natNotoc },
  };
}
