import ReactDOMServer from "react-dom/server";
import { twMerge } from "tailwind-merge";
import { AirportDot } from "~/features/flight/components/Map/Element/AirportDot";
import { RingLabel } from "~/features/route/components/Chart/RingLabel";
import { ringAirports } from "~/features/route/model/calculation/etopsRings.calculation";
import type { GlobeRouteScene } from "~/features/route/model/globeRouteOverlay.model";
import { fixLabelClassName } from "~/features/route/model/mapper/routeFixMarks.mapper";
import { toMapLibreZoom } from "~/shared/lib/mapCameraView";
import type { GlobeMarker } from "~/shared/ui/Globe/GlobeMap";

export function fixGlobeMarkers(
  scene: GlobeRouteScene,
  emphasis = 1,
  highlightedKey: string | null = null,
  onSelect?: (ordinal: number) => void,
): GlobeMarker[] {
  return scene.fixes.flatMap((fix) => {
    if (fix.isAirport) return [];

    const { ordinal, position, namedFrom } = fix;
    const isHighlighted = fix.key === highlightedKey;
    const onClick = onSelect !== undefined && ordinal !== null ? () => onSelect(ordinal) : undefined;
    const name: GlobeMarker = {
      id: fix.key,
      position,
      onClick,
      minZoom: isHighlighted ? undefined : toMapLibreZoom(namedFrom),
      html: ReactDOMServer.renderToString(
        <div style={{ opacity: emphasis }}>
          <span
            className={twMerge(
              fixLabelClassName(fix),
              isHighlighted && "map-fix-label--active",
              onClick !== undefined && "cursor-pointer",
            )}
          >
            {fix.name}
          </span>
        </div>,
      ),
    };
    if (!fix.etops) return [name];

    return [
      {
        id: `${fix.key}-point`,
        position,
        onClick,
        html: ReactDOMServer.renderToString(<span className="map-etops-point" style={{ opacity: emphasis }} />),
      },
      name,
    ];
  });
}

export function hoveredFixKey(properties: Record<string, unknown> | null): string | null {
  const key = properties?.key;
  return typeof key === "string" ? key : null;
}

export function selectableFixOrdinal(properties: Record<string, unknown> | null): number | null {
  const ordinal = properties?.ordinal;
  return typeof ordinal === "number" ? ordinal : null;
}

export function ringTitleGlobeMarkers(scene: GlobeRouteScene, emphasis = 1): GlobeMarker[] {
  return scene.ringNames.map(({ key, ring, position, shownFrom }) => ({
    id: `ring-${key}`,
    position,
    minZoom: toMapLibreZoom(shownFrom),
    html: ReactDOMServer.renderToString(
      <div style={{ opacity: emphasis }}>
        <RingLabel ring={ring} />
      </div>,
    ),
  }));
}

export function ringAirportGlobeMarkers(scene: GlobeRouteScene, emphasis = 1): GlobeMarker[] {
  return ringAirports(scene.rings, scene.route).map(({ icaoCode, position }) => ({
    id: `ring-airport-${icaoCode}`,
    position,
    html: ReactDOMServer.renderToString(
      <div style={{ opacity: emphasis }}>
        <AirportDot icaoCode={icaoCode} tone="etops" />
      </div>,
    ),
    layer: 2,
  }));
}
