import type { RouteTheme, RouteTrack, RouteTrackKind } from "~/features/rotation/model/rotationRoute.model";
import { ROUTE_HIT_LAYER } from "~/features/rotation/model/rotationRoute.model";
import { type GlobeOverlay, lineSource } from "~/shared/lib/globeStyle";

const PALETTE = {
  light: { route: "#5850ec", receded: "#6b7280", recededOpacity: 0.6, lit: "#4f46e5" },
  dark: { route: "#8da2fb", receded: "#9ca3af", recededOpacity: 0.5, lit: "#818cf8" },
} as const;

function linesOf(tracks: RouteTrack[], kind: RouteTrackKind, highlightedLegId: string | null) {
  return tracks
    .filter((track) => track.kind === kind && track.legId !== highlightedLegId)
    .map((track) => ({ path: track.path }));
}

export function rotationRouteOverlay(
  tracks: RouteTrack[],
  highlightedLegId: string | null,
  theme: RouteTheme,
): GlobeOverlay {
  const palette = PALETTE[theme];
  const lit = tracks.find((track) => track.legId === highlightedLegId) ?? null;
  const color = lit === null ? palette.route : palette.receded;
  const opacity = lit === null ? 0.9 : palette.recededOpacity;

  return {
    sources: {
      "rotation-route-flown": lineSource(linesOf(tracks, "flown", highlightedLegId)),
      "rotation-route-planned": lineSource(linesOf(tracks, "planned", highlightedLegId)),
      "rotation-route-lit-flown": lineSource(lit?.kind === "flown" ? [{ path: lit.path }] : []),
      "rotation-route-lit-planned": lineSource(lit?.kind === "planned" ? [{ path: lit.path }] : []),
      [ROUTE_HIT_LAYER]: lineSource(tracks.map((track) => ({ path: track.path, properties: { legId: track.legId } }))),
    },
    layers: [
      {
        id: "rotation-route-flown",
        type: "line",
        source: "rotation-route-flown",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": color, "line-width": 2.25, "line-opacity": opacity },
      },
      {
        id: "rotation-route-planned",
        type: "line",
        source: "rotation-route-planned",
        paint: { "line-color": color, "line-width": 2, "line-dasharray": [2.5, 2], "line-opacity": opacity },
      },
      {
        id: ROUTE_HIT_LAYER,
        type: "line",
        source: ROUTE_HIT_LAYER,
        paint: { "line-color": palette.route, "line-width": 16, "line-opacity": 0 },
      },
      {
        id: "rotation-route-lit-planned",
        type: "line",
        source: "rotation-route-lit-planned",
        paint: { "line-color": palette.lit, "line-width": 3.5, "line-dasharray": [2, 1.5] },
      },
      {
        id: "rotation-route-lit-flown",
        type: "line",
        source: "rotation-route-lit-flown",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": palette.lit, "line-width": 3.5 },
      },
    ],
  };
}
