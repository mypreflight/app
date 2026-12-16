import { useEffect, useState } from "react";
import type { CabinClass, CabinSeatCounts, CabinSeatMap } from "~/features/cabin-layout/model/cabinLayout.model";
import { CABIN_ORDER } from "~/features/cabin-layout/model/seatAppearance.model";
import type { Flight } from "~/features/flight/model/flight.model";
import { useApi } from "~/shared/api/useApi";

export type CabinSeats = {
  cabin: CabinClass;
  seats: number;
};

export type CabinCapacity = {
  layoutId: string;
  totalSeats: number;
  cabins: CabinSeats[];
};

function cabinsOf(seatCounts: CabinSeatCounts): CabinSeats[] {
  return CABIN_ORDER.filter((cabin) => (seatCounts[cabin] ?? 0) > 0).map((cabin) => ({
    cabin,
    seats: seatCounts[cabin] ?? 0,
  }));
}

export function capacityOf(layoutId: string, seatMap: CabinSeatMap): CabinCapacity {
  return { layoutId, totalSeats: seatMap.totalSeats, cabins: cabinsOf(seatMap.seatCounts) };
}

export function useCabinCapacity(flight: Flight): CabinCapacity | null {
  const { cabinLayoutService } = useApi();
  const [capacity, setCapacity] = useState<CabinCapacity | null>(null);

  const layoutId = flight.aircraft.cabinLayout?.id ?? null;

  useEffect(() => {
    if (layoutId === null) {
      setCapacity(null);
      return;
    }

    let cancelled = false;

    cabinLayoutService
      .fetchSeatMap(layoutId)
      .then((seatMap) => {
        if (!cancelled) {
          setCapacity(capacityOf(layoutId, seatMap));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCapacity(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [cabinLayoutService, layoutId]);

  return capacity;
}
