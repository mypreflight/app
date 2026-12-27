import { useMemo } from "react";
import type { MapAirport } from "~/features/flight/model/routeSearch.model";
import { useAirportMarkers } from "~/features/live-map/hooks/useAirportMarkers";
import { useRouteBriefingState } from "~/features/route/hooks/useRouteBriefing";

export type MapAirports = {
  /** The flight plan's own, in its order. */
  etops: MapAirport[];
  /** Every airport the search knows. */
  all: MapAirport[];
};

export function useMapAirports(): MapAirports {
  const { briefing, airports } = useRouteBriefingState();
  const markers = useAirportMarkers();
  const plan = briefing?.etops ?? null;

  return useMemo(() => {
    const etops = (plan?.airports ?? []).flatMap(({ airportId }): MapAirport[] => {
      const airport = airports.get(airportId);

      return airport === undefined ? [] : [airport];
    });
    const planned = new Set(etops.map(({ id }) => id));

    return { etops, all: [...etops, ...(markers ?? []).filter(({ id }) => !planned.has(id))] };
  }, [plan, airports, markers]);
}
