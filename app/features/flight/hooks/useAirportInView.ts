import { useState } from "react";
import { useMap, useMapEvents } from "react-leaflet";
import type { Airport } from "~/features/airport";
import { airportInView } from "~/features/flight/model/calculation/airportInView.calculation";

function wrapsToOneWorld(longitude: number): boolean {
  return longitude >= -180 && longitude <= 180;
}

export function useAirportInView(airports: Airport[], isWatching: boolean): Airport | null {
  const map = useMap();
  const look = () => {
    const { lat, lng } = map.getCenter();
    return isWatching ? (airportInView(airports, [lat, lng], map.getZoom())?.id ?? null) : null;
  };
  const [seenId, setSeenId] = useState<string | null>(look);
  const watch = () => {
    const next = look();
    const center = map.getCenter();
    if (next !== null && !wrapsToOneWorld(center.lng)) {
      map.setView(center.wrap(), map.getZoom(), { animate: false });
    }
    setSeenId(next);
  };
  useMapEvents({ moveend: watch, zoomend: watch });

  return isWatching ? (airports.find(({ id }) => id === seenId) ?? null) : null;
}
