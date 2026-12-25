import React, { Suspense } from "react";
import { twMerge } from "tailwind-merge";
import { MapSettingsProvider } from "~/app-state/useMapSettings";
import type { AirportMarker } from "~/features/airport";
import type { RouteTrack } from "~/features/rotation/model/rotationRoute.model";
import { TintedCard } from "~/shared/ui/Layout/TintedCard";
import { TINTED_MUTED } from "~/shared/ui/Layout/tintedCardLayout";
import { MapAttribution } from "~/shared/ui/Map/MapAttribution";

const PilotRotationRouteGlobe = React.lazy(() =>
  import("~/features/rotation/components/Route/PilotRotationRouteGlobe").then((module) => ({
    default: module.PilotRotationRouteGlobe,
  })),
);

type Props = {
  tracks: RouteTrack[];
  airports: AirportMarker[];
  highlightedLegId: string | null;
  onHighlight: (legId: string | null) => void;
  onOpen: (legId: string) => void;
};

type KeyProps = {
  dashed: boolean;
  children: React.ReactNode;
};

function RouteKey({ dashed, children }: KeyProps) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        aria-hidden={true}
        className={
          dashed
            ? "w-4 border-t-2 border-dashed border-indigo-500 dark:border-indigo-300"
            : "h-0.5 w-4 rounded-full bg-indigo-600 dark:bg-indigo-300"
        }
      />
      {children}
    </span>
  );
}

export function PilotRotationRoute({ tracks, airports, highlightedLegId, onHighlight, onOpen }: Props) {
  const hasFlown = tracks.some((track) => track.kind === "flown");
  const hasPlanned = tracks.some((track) => track.kind === "planned");

  return (
    <TintedCard
      title="Route"
      className="h-full"
      aside={
        <span className={twMerge(TINTED_MUTED, "flex items-center gap-3 self-center")}>
          {hasFlown && <RouteKey dashed={false}>Flown</RouteKey>}
          {hasPlanned && <RouteKey dashed={true}>Great circle</RouteKey>}
        </span>
      }
    >
      <div className="history-sky relative isolate h-80 overflow-hidden rounded-xl border border-gray-200/80 sm:h-96 lg:h-auto lg:min-h-80 lg:flex-1 lg:basis-0 dark:border-gray-800">
        {tracks.length === 0 ? (
          <p className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-gray-500 dark:text-gray-400">
            The route shows here once the rotation's airports are known.
          </p>
        ) : (
          <Suspense fallback={<div className="absolute inset-0" />}>
            <PilotRotationRouteGlobe
              tracks={tracks}
              airports={airports}
              highlightedLegId={highlightedLegId}
              onHighlight={onHighlight}
              onOpen={onOpen}
            />
          </Suspense>
        )}
        <MapSettingsProvider>
          <MapAttribution />
        </MapSettingsProvider>
      </div>
    </TintedCard>
  );
}
