import React, { Suspense } from "react";
import { MapSettingsProvider } from "~/app-state/useMapSettings";
import { usePageTitle } from "~/shared/hooks/usePageTitle";

const LiveMap = React.lazy(() =>
  import("~/features/live-map/components/LiveMap").then((module) => ({ default: module.LiveMap })),
);

export default function MapIndexRoute() {
  usePageTitle("Live flight map");

  return (
    <MapSettingsProvider>
      <Suspense fallback={<div className="h-dvh-safe w-full bg-gray-100 dark:bg-gray-950" />}>
        <LiveMap />
      </Suspense>
    </MapSettingsProvider>
  );
}
