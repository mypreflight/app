import React from "react";
import type { CabinSeat, Deck } from "~/features/cabin-layout/model/cabinLayout.model";
import { seatKey } from "~/features/cabin-layout/model/calculation/seatIndex.calculation";
import type { SeatMode } from "~/features/cabin-layout/model/seatAppearance.model";
import { SeatOccupantFacts } from "~/features/flight/components/Cabin/SeatOccupantFacts";
import { passengersBySeat } from "~/features/flight/model/calculation/manifest.calculation";
import {
  type ManifestPassenger,
  PassengerStatus,
  type SpecialServiceRequest,
} from "~/features/flight/model/flight.model";
import { toHuman } from "~/i18n/translate";

export enum SeatOccupancy {
  Boarded = "boarded",
  SpecialService = "special_service",
  NoShow = "no_show",
  Empty = "empty",
}

const OCCUPANCY_ORDER: SeatOccupancy[] = [
  SeatOccupancy.Boarded,
  SeatOccupancy.SpecialService,
  SeatOccupancy.NoShow,
  SeatOccupancy.Empty,
];

const OCCUPANCY_FILLS: Record<SeatOccupancy, string> = {
  [SeatOccupancy.Boarded]: "bg-indigo-600 border-indigo-800 dark:bg-indigo-400 dark:border-indigo-200",
  [SeatOccupancy.SpecialService]: "bg-amber-400 border-amber-700 dark:bg-amber-300 dark:border-amber-100",
  [SeatOccupancy.NoShow]: "bg-rose-100 border-dashed border-rose-500 dark:bg-rose-950 dark:border-rose-400",
  [SeatOccupancy.Empty]: "bg-white border-gray-300 dark:bg-gray-900 dark:border-gray-600",
};

const OCCUPANCY_LABELS: Record<SeatOccupancy, string> = {
  [SeatOccupancy.Boarded]: "Boarded",
  [SeatOccupancy.SpecialService]: "Special service",
  [SeatOccupancy.NoShow]: "No-show",
  [SeatOccupancy.Empty]: "Empty",
};

function occupancyOf(passenger: ManifestPassenger | undefined, request: SpecialServiceRequest | null): SeatOccupancy {
  if (passenger === undefined) {
    return SeatOccupancy.Empty;
  }
  if (passenger.status === PassengerStatus.NoShow) {
    return SeatOccupancy.NoShow;
  }
  if (passenger.ssr === null || (request !== null && passenger.ssr !== request)) {
    return SeatOccupancy.Boarded;
  }
  return SeatOccupancy.SpecialService;
}

export function occupancyMode(passengers: ManifestPassenger[], request: SpecialServiceRequest | null = null): SeatMode {
  const seated = passengersBySeat(passengers);
  const occupantOf = (seat: CabinSeat, deck: Deck) => seated.get(seatKey(deck, seat.designator));
  const labels: Record<SeatOccupancy, string> = {
    ...OCCUPANCY_LABELS,
    [SeatOccupancy.SpecialService]:
      request === null ? OCCUPANCY_LABELS[SeatOccupancy.SpecialService] : toHuman.flight.specialServiceRequest(request),
  };

  return {
    resolve: (seat, deck) => {
      const occupancy = occupancyOf(occupantOf(seat, deck), request);

      return { fill: OCCUPANCY_FILLS[occupancy], label: labels[occupancy] };
    },
    legend: (seats, deck) => {
      const present = new Set(seats.map((seat) => occupancyOf(occupantOf(seat, deck), request)));

      return OCCUPANCY_ORDER.filter((occupancy) => present.has(occupancy)).map((occupancy) => ({
        key: occupancy,
        label: labels[occupancy],
        fill: OCCUPANCY_FILLS[occupancy],
      }));
    },
    tooltip: (seat, deck) => <SeatOccupantFacts seat={seat} passenger={occupantOf(seat, deck) ?? null} />,
  };
}
