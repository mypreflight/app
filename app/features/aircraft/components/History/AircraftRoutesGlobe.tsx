import React, { useMemo } from "react";
import type { AircraftHistoryRoute } from "~/features/aircraft/model/aircraftHistory.model";
import { routeAirports } from "~/features/aircraft/model/calculation/aircraftHistory.calculation";
import {
  aircraftRoutesOverlay,
  aircraftRoutesPoints,
} from "~/features/aircraft/model/mapper/aircraftRoutesGlobe.mapper";
import { airportGlobeMarkers } from "~/features/flight/components/Map/Globe/globeMarkers";
import type { GlobeInsets } from "~/shared/lib/globeCamera";
import type { GlobeCameraTarget, GlobeMarker } from "~/shared/ui/Globe/GlobeMap";
import { LazyGlobeMap } from "~/shared/ui/Globe/LazyGlobeMap";
import { TintedCard } from "~/shared/ui/Layout/TintedCard";

type Props = {
  routes: AircraftHistoryRoute[];
};

const NO_INSETS: GlobeInsets = { top: 0, bottom: 0 };
const MAX_FIT_ZOOM = 6;

export function AircraftRoutesGlobe({ routes }: Props) {
  const overlay = useMemo(() => aircraftRoutesOverlay(routes), [routes]);
  const markers = useMemo(
    () => routeAirports(routes).flatMap((airport) => airportGlobeMarkers(airport)) satisfies GlobeMarker[],
    [routes],
  );
  const target = useMemo(
    (): GlobeCameraTarget => ({
      key: "aircraft-routes",
      kind: "fit",
      maxZoom: MAX_FIT_ZOOM,
      points: aircraftRoutesPoints(routes),
    }),
    [routes],
  );

  return (
    <TintedCard
      title="Routes flown"
      aside={
        <span className="font-mono text-xs tabular-nums text-gray-500 dark:text-gray-400">
          {routes.length === 1 ? "1 route" : `${routes.length.toLocaleString("en-US")} routes`}
        </span>
      }
      className="h-full"
    >
      <div
        role="img"
        aria-label={`Globe showing ${routes.map((route) => `${route.from.iataCode} to ${route.to.iataCode}`).join(", ")}`}
        className="history-sky relative -mx-1 h-64 overflow-hidden rounded-xl"
      >
        <LazyGlobeMap
          overlay={overlay}
          target={target}
          insets={NO_INSETS}
          markers={markers}
          className="absolute inset-0 bg-transparent dark:bg-transparent"
        />
      </div>
    </TintedCard>
  );
}
