import type { ThemeMode } from "flowbite-react";
import type { DataDrivenPropertyValueSpecification } from "maplibre-gl";
import { ringArcs } from "~/features/route/model/calculation/ringArcs.calculation";
import { FIX_LAYER, FIX_TARGET_LAYER, type GlobeRouteScene } from "~/features/route/model/globeRouteOverlay.model";
import {
  casingColor,
  ETOPS_REACH_OPACITY,
  etopsLineColor,
  etopsReachColor,
  routeLineColor,
} from "~/features/route/model/mapper/chartColors.mapper";
import type { RouteFixMark } from "~/features/route/model/routeFixMarks.model";
import {
  ETOPS_LIMIT,
  ETOPS_REACH,
  FIX_DOT,
  LINE_CASING_OPACITY,
  ROUTE_AHEAD,
  ROUTE_PASSED,
} from "~/features/route/model/routeStyle.model";
import { type GlobeOverlay, lineSource, pointSource, polygonSource } from "~/shared/lib/globeStyle";
import { toMapLibreZoom } from "~/shared/lib/mapCameraView";
import { RUNWAY_COLOR } from "~/shared/lib/mapColors";

const ROUND = { "line-cap": "round", "line-join": "round" } as const;

const NAME_ZOOMS = Array.from({ length: 21 }, (_, index) => toMapLibreZoom(1 + index / 2));

function fixProperties({ key, ordinal, namedFrom }: RouteFixMark): Record<string, string | number> {
  const properties = { key, namedFrom: toMapLibreZoom(namedFrom) };

  return ordinal === null ? properties : { ...properties, ordinal };
}

/** A waypoint's dot comes with its name. */
function onceNamed(shown: number): DataDrivenPropertyValueSpecification<number> {
  const stops = NAME_ZOOMS.flatMap((zoom) => [zoom, ["case", ["<=", ["get", "namedFrom"], zoom], shown, 0]]);

  return ["step", ["zoom"], 0, ...stops] as DataDrivenPropertyValueSpecification<number>;
}

export function globeRouteOverlay(scene: GlobeRouteScene, mode: ThemeMode, emphasis = 1): GlobeOverlay {
  const color = routeLineColor(mode);
  const casing = casingColor(mode);

  return {
    sources: {
      "briefing-route-passed": lineSource([{ path: scene.progress.passed }]),
      "briefing-route": lineSource([{ path: scene.progress.ahead }]),
      "briefing-track": lineSource([{ path: scene.track }]),
      "briefing-fixes": pointSource(
        scene.fixes.map((fix) => ({ position: fix.position, properties: fixProperties(fix) })),
      ),
      "briefing-fix-dots": pointSource(
        scene.fixes
          .filter(({ etops, isAirport }) => !etops && !isAirport)
          .map((fix) => ({ position: fix.position, properties: fixProperties(fix) })),
      ),
      "briefing-selected-fix": pointSource(scene.selected === null ? [] : [{ position: scene.selected }]),
    },
    layers: [
      {
        id: "briefing-track",
        type: "line",
        source: "briefing-track",
        layout: ROUND,
        paint: {
          "line-color": RUNWAY_COLOR,
          "line-width": 2.5,
          "line-opacity": 0.85 * emphasis,
          "line-dasharray": [0.8, 3.2],
        },
      },
      {
        id: "briefing-route-passed",
        type: "line",
        source: "briefing-route-passed",
        layout: ROUND,
        paint: {
          "line-color": color,
          "line-width": ROUTE_PASSED.width,
          "line-opacity": ROUTE_PASSED.opacity * emphasis,
        },
      },
      {
        id: "briefing-route-casing",
        type: "line",
        source: "briefing-route",
        layout: ROUND,
        paint: {
          "line-color": casing,
          "line-width": ROUTE_AHEAD.casing,
          "line-opacity": LINE_CASING_OPACITY * emphasis,
        },
      },
      {
        id: "briefing-route",
        type: "line",
        source: "briefing-route",
        layout: ROUND,
        paint: {
          "line-color": color,
          "line-width": ROUTE_AHEAD.width,
          "line-opacity": ROUTE_AHEAD.opacity * emphasis,
        },
      },
      {
        id: FIX_LAYER,
        type: "circle",
        source: "briefing-fix-dots",
        paint: {
          "circle-radius": FIX_DOT.radius,
          "circle-color": casing,
          "circle-opacity": onceNamed(emphasis),
          "circle-stroke-color": color,
          "circle-stroke-width": FIX_DOT.stroke,
          "circle-stroke-opacity": onceNamed(emphasis),
        },
      },
      {
        id: FIX_TARGET_LAYER,
        type: "circle",
        source: "briefing-fixes",
        paint: { "circle-radius": 9, "circle-opacity": 0 },
      },
      {
        id: "briefing-selected-fix",
        type: "circle",
        source: "briefing-selected-fix",
        paint: {
          "circle-radius": 6,
          "circle-color": color,
          "circle-opacity": emphasis,
          "circle-stroke-color": casing,
          "circle-stroke-width": 2,
          "circle-stroke-opacity": emphasis,
        },
      },
    ],
  };
}

/** Within an hour of an ETOPS airport the sea is lighter; the rule's limit is drawn only where the route crosses it. */
export function globeEtopsRingsOverlay(scene: GlobeRouteScene, mode: ThemeMode, emphasis = 1): GlobeOverlay {
  const color = etopsLineColor(mode);
  const reach = scene.rings.filter(({ kind }) => kind === "threshold");
  const limits = ringArcs(scene.rings, scene.route);

  return {
    sources: {
      "etops-reach": polygonSource(reach.map(({ path }) => ({ ring: path.slice(0, -1) }))),
      "etops-reach-edge": lineSource(reach.map(({ path }) => ({ path }))),
      "etops-limits": lineSource(limits.map(({ path }) => ({ path }))),
    },
    layers: [
      {
        id: "etops-reach",
        type: "fill",
        source: "etops-reach",
        paint: { "fill-color": etopsReachColor(mode), "fill-opacity": ETOPS_REACH_OPACITY[mode] * emphasis },
      },
      {
        id: "etops-reach-edge",
        type: "line",
        source: "etops-reach-edge",
        paint: {
          "line-color": color,
          "line-width": ETOPS_REACH.width,
          "line-opacity": ETOPS_REACH.opacity * emphasis,
          "line-dasharray": ETOPS_REACH.dash.map((length) => length / ETOPS_REACH.width),
        },
      },
      {
        id: "etops-limits-casing",
        type: "line",
        source: "etops-limits",
        layout: { "line-cap": "round" },
        paint: {
          "line-color": casingColor(mode),
          "line-width": ETOPS_LIMIT.casing,
          "line-opacity": LINE_CASING_OPACITY * emphasis,
        },
      },
      {
        id: "etops-limits",
        type: "line",
        source: "etops-limits",
        layout: { "line-cap": "round" },
        paint: {
          "line-color": color,
          "line-width": ETOPS_LIMIT.width,
          "line-opacity": ETOPS_LIMIT.opacity * emphasis,
        },
      },
    ],
  };
}
