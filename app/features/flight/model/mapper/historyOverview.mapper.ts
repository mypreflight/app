import {
  HISTORY_HIT_LAYER,
  type HistoryOverviewSources,
  type HistoryOverviewTheme,
} from "~/features/flight/model/historyOverview.model";
import type { GlobeOverlay } from "~/shared/lib/globeStyle";

const PALETTE = {
  light: { line: "#6b7280", lineOpacity: 0.6, active: "#4f46e5", dot: "#6b7280", halo: "#ffffff" },
  dark: { line: "#9ca3af", lineOpacity: 0.5, active: "#818cf8", dot: "#9ca3af", halo: "#111827" },
} as const;

const RECEDED_OPACITY = 0.18;

type OverviewOptions = {
  sources: HistoryOverviewSources;
  activeSources: HistoryOverviewSources;
  receded: boolean;
  theme: HistoryOverviewTheme;
};

export function historyOverviewOverlay({ sources, activeSources, receded, theme }: OverviewOptions): GlobeOverlay {
  const palette = PALETTE[theme];
  const lineOpacity = receded ? RECEDED_OPACITY : palette.lineOpacity;

  return {
    sources: { ...sources, ...activeSources },
    layers: [
      {
        id: "history-flown",
        type: "line",
        source: "history-flown",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": palette.line, "line-width": 1.75, "line-opacity": lineOpacity },
      },
      {
        id: "history-planned",
        type: "line",
        source: "history-planned",
        paint: {
          "line-color": palette.line,
          "line-width": 1.5,
          "line-opacity": lineOpacity,
          "line-dasharray": [3, 3],
        },
      },
      {
        id: "history-airports",
        type: "circle",
        source: "history-airports",
        paint: {
          "circle-radius": 2.5,
          "circle-color": palette.dot,
          "circle-opacity": receded ? RECEDED_OPACITY : 0.9,
          "circle-stroke-color": palette.halo,
          "circle-stroke-width": 1,
          "circle-stroke-opacity": receded ? RECEDED_OPACITY : 0.9,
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
