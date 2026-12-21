import type { CabinClass } from "~/features/cabin-layout/model/cabinLayout.model";
import type { CancelledLegChoice, StatedCancellationReason } from "~/features/flight/model/cancellation.model";

export type DestinationAlternateEntry = {
  id: string;
  airportId: string;
};

export type CreateFlightFormData = {
  isIdentitySubmitted: boolean;
  isRouteSubmitted: boolean;
  isScheduleSubmitted: boolean;
  identity: {
    flightNumber: string;
    callsign: string;
    aircraftId: string;
    operatorId: string;
  };
  route: {
    departureAirportId: string;
    destinationAirportId: string;
    destinationAlternates: DestinationAlternateEntry[];
    etopsEntryAirportId: string;
    etopsExitAirportId: string;
    enrouteAlternateAirportId: string;
  };
  schedule: {
    offBlockTime: Date;
    takeoffTime: Date;
    arrivalTime: Date;
    onBlockTime: Date;
  };
};

export function initCreateFlightData(): CreateFlightFormData {
  const currentDate = new Date();
  currentDate.setSeconds(0, 0);

  return {
    isIdentitySubmitted: false,
    isRouteSubmitted: false,
    isScheduleSubmitted: false,
    identity: {
      flightNumber: "",
      callsign: "",
      aircraftId: "",
      operatorId: "",
    },
    route: {
      departureAirportId: "",
      destinationAirportId: "",
      destinationAlternates: [],
      etopsEntryAirportId: "",
      etopsExitAirportId: "",
      enrouteAlternateAirportId: "",
    },
    schedule: {
      offBlockTime: currentDate,
      takeoffTime: currentDate,
      arrivalTime: currentDate,
      onBlockTime: currentDate,
    },
  };
}

export type FlatLoadsheetFormData = {
  pilots: number;
  reliefPilots: number;
  cabinCrew: number;
  passengers: number;
  passengersByCabin: Partial<Record<CabinClass, number | "">>;
  cargo: number;
  payload: number;
  zeroFuelWeight: number;
  trip: number;
  taxi: number;
  alternate: number;
  reserve: number;
  contingencyAmount: number;
  contingencyType: string;
  mel: number;
  atc: number;
  wxx: number;
  extra: number;
  etops: number;
  tankering: number;
  averageFuelFlow: number;
  maxTanks: number;
};

export type FlatCloseFlightFormData = {
  actualFuelBurned: number | "";
};

export function initCloseFlightData(): FlatCloseFlightFormData {
  return { actualFuelBurned: "" };
}

export type CancelFlightFormData = {
  reason: StatedCancellationReason | "";
  note: string;
  choice: CancelledLegChoice | "";
};

export function initCancelFlightData(): CancelFlightFormData {
  return { reason: "", note: "", choice: "" };
}

export type CaptainFormData = {
  captainId: string;
};

export function initCaptainData(captainId: string | null): CaptainFormData {
  return { captainId: captainId ?? "" };
}
