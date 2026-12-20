import { useThemeMode } from "flowbite-react";
import React, { useMemo } from "react";
import type { AircraftHistoryRoute } from "~/features/aircraft/model/aircraftHistory.model";
import {
  aircraftRoutesOverlay,
  aircraftRoutesPoints,
} from "~/features/aircraft/model/mapper/aircraftRoutesGlobe.mapper";
import type { GlobeInsets } from "~/shared/lib/globeCamera";
import type { GlobeCameraTarget, GlobeMarker } from "~/shared/ui/Globe/GlobeMap";
import { LazyGlobeMap } from "~/shared/ui/Globe/LazyGlobeMap";
import { TintedCard } from "~/shared/ui/Layout/TintedCard";

type Props = {
  routes: AircraftHistoryRoute[];
};

const NO_INSETS: GlobeInsets = { top: 0, bottom: 0 };
const MAX_FIT_ZOOM = 6;
const NO_MARKERS: GlobeMarker[] = [];

export function AircraftRoutesGlobe({ routes }: Props) {
  const { computedMode } = useThemeMode();
  const theme = computedMode === "dark" ? "dark" : "light";
  const overlay = useMemo(() => aircraftRoutesOverlay(routes, theme), [routes, theme]);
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
      className="h-full"
      aside={
        <span className="font-mono text-xs tabular-nums text-gray-500 dark:text-gray-400">
          {routes.length === 1 ? "1 route" : `${routes.length.toLocaleString("en-US")} routes`}
        </span>
      }
    >
      <div
        role="img"
        aria-label={`Globe showing ${routes.map((route) => `${route.from.iataCode} to ${route.to.iataCode}`).join(", ")}`}
        className="history-sky relative -mx-1 h-64 overflow-hidden rounded-xl lg:h-auto lg:min-h-64 lg:flex-1"
      >
        <LazyGlobeMap
          overlay={overlay}
          target={target}
          insets={NO_INSETS}
          markers={NO_MARKERS}
          className="absolute inset-0 bg-transparent dark:bg-transparent"
        />
      </div>
    </TintedCard>
  );
}
