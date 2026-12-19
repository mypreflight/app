import type { TransitionSpecification } from "maplibre-gl";
import { HISTORY_LIST_FADE_IN_MS, HISTORY_LIST_FADE_OUT_MS } from "~/features/flight/model/flightHistory.model";
import {
  HISTORY_HIT_LAYER,
  type HistoryOverviewSources,
  type HistoryOverviewTheme,
  type RouteFadePhase,
} from "~/features/flight/model/historyOverview.model";
import type { GlobeOverlay } from "~/shared/lib/globeStyle";

const PALETTE = {
  light: { line: "#6b7280", lineOpacity: 0.6, active: "#4f46e5", dot: "#6b7280", halo: "#ffffff" },
  dark: { line: "#9ca3af", lineOpacity: 0.5, active: "#818cf8", dot: "#9ca3af", halo: "#111827" },
} as const;

const DOT_OPACITY = 0.9;
const RECEDED_OPACITY = 0.18;
// MapLibre's own, for the routes receding behind an opened flight
const DEFAULT_TRANSITION_MS = 300;

type OverviewOptions = {
  sources: HistoryOverviewSources;
  activeSources: HistoryOverviewSources;
  receded: boolean;
  theme: HistoryOverviewTheme;
  fadePhase: RouteFadePhase;
};

function fadeTransition(phase: RouteFadePhase): TransitionSpecification {
  const duration =
    phase === "out" ? HISTORY_LIST_FADE_OUT_MS : phase === "in" ? HISTORY_LIST_FADE_IN_MS : DEFAULT_TRANSITION_MS;
  return { duration, delay: 0 };
}

export function historyOverviewOverlay({
  sources,
  activeSources,
  receded,
  theme,
  fadePhase,
}: OverviewOptions): GlobeOverlay {
  const palette = PALETTE[theme];
  const isHidden = fadePhase === "out" || fadePhase === "swapped";
  const lineOpacity = isHidden ? 0 : receded ? RECEDED_OPACITY : palette.lineOpacity;
  const dotOpacity = isHidden ? 0 : receded ? RECEDED_OPACITY : DOT_OPACITY;
  const transition = fadeTransition(fadePhase);

  return {
    sources: { ...sources, ...activeSources },
    layers: [
      {
        id: "history-flown",
        type: "line",
        source: "history-flown",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": palette.line,
          "line-width": 1.75,
          "line-opacity-transition": transition,
          "line-opacity": lineOpacity,
        },
      },
      {
        id: "history-planned",
        type: "line",
        source: "history-planned",
        paint: {
          "line-color": palette.line,
          "line-width": 1.5,
          "line-dasharray": [3, 3],
          "line-opacity-transition": transition,
          "line-opacity": lineOpacity,
        },
      },
      {
        id: "history-airports",
        type: "circle",
        source: "history-airports",
        paint: {
          "circle-radius": 2.5,
          "circle-color": palette.dot,
          "circle-stroke-color": palette.halo,
          "circle-stroke-width": 1,
          "circle-opacity-transition": transition,
          "circle-opacity": dotOpacity,
          "circle-stroke-opacity-transition": transition,
          "circle-stroke-opacity": dotOpacity,
        },
      },
      {
        id: HISTORY_HIT_LAYER,
        type: "line",
        source: HISTORY_HIT_LAYER,
        paint: { "line-color": palette.line, "line-width": 14, "line-opacity": 0 },
      },
      {
        id: "history-active-planned",
        type: "line",
        source: "history-active-planned",
        paint: { "line-color": palette.active, "line-width": 3, "line-dasharray": [2, 2] },
      },
      {
        id: "history-active-flown",
        type: "line",
        source: "history-active-flown",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": palette.active, "line-width": 3 },
      },
    ],
  };
}
