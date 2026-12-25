import { useThemeMode } from "flowbite-react";
import React, { useMemo } from "react";
import type { AirportMarker } from "~/features/airport";
import { airportGlobeMarkers } from "~/features/flight/components/Map/Globe/globeMarkers";
import { routePoints } from "~/features/rotation/model/calculation/rotationRoute.calculation";
import { rotationRouteOverlay } from "~/features/rotation/model/mapper/rotationRoute.mapper";
import { ROUTE_HIT_LAYER, type RouteTrack } from "~/features/rotation/model/rotationRoute.model";
import type { GlobeInsets } from "~/shared/lib/globeCamera";
import { type GlobeCameraTarget, GlobeMap, type GlobeMarker } from "~/shared/ui/Globe/GlobeMap";

const INSETS: GlobeInsets = { top: 0, bottom: 0 };

type Props = {
  tracks: RouteTrack[];
  airports: AirportMarker[];
  highlightedLegId: string | null;
  onHighlight: (legId: string | null) => void;
  onOpen: (legId: string) => void;
};

function legIdOf(properties: Record<string, unknown> | null): string | null {
  return typeof properties?.legId === "string" ? properties.legId : null;
}

export function PilotRotationRouteGlobe({ tracks, airports, highlightedLegId, onHighlight, onOpen }: Props) {
  const { computedMode } = useThemeMode();
  const theme = computedMode === "dark" ? "dark" : "light";
  const overlay = useMemo(
    () => rotationRouteOverlay(tracks, highlightedLegId, theme),
    [tracks, highlightedLegId, theme],
  );
  const markers = useMemo((): GlobeMarker[] => airports.flatMap((airport) => airportGlobeMarkers(airport)), [airports]);
  const initialTarget = useMemo(
    (): GlobeCameraTarget => ({ key: "rotation-route", kind: "fit", points: routePoints(tracks) }),
    [tracks],
  );

  return (
    <GlobeMap
      overlay={overlay}
      target={null}
      initialTarget={initialTarget}
      insets={INSETS}
      markers={markers}
      clickableLayer={ROUTE_HIT_LAYER}
      onFeatureHover={(properties) => onHighlight(legIdOf(properties))}
      onFeatureClick={(properties) => {
        const legId = legIdOf(properties);
        if (legId !== null) onOpen(legId);
      }}
      className="absolute inset-0 bg-transparent dark:bg-transparent"
    />
  );
}
