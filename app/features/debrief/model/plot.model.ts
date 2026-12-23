import type { TracePoint } from "~/features/debrief/model/debrief.model";

export enum PlotTone {
  Vertical = "vertical",
  Speed = "speed",
  Sideways = "sideways",
  Attitude = "attitude",
  Load = "load",
}

export type PlotDomain = readonly [number, number];

export type PlotTick = {
  value: number;
  label: string;
};

export type PlotGuide = {
  key: string;
  points: PlotDomain[];
  isBold: boolean;
};

export type PlotBand = {
  upper: PlotDomain[];
  lower: PlotDomain[];
};

export type PlotKeyEntry = {
  label: string;
  isBand: boolean;
};

export type PlotRow = {
  key: string;
  label: string;
  tone: PlotTone;
  fillsFrom: number;
  height: number;
  domain: PlotDomain;
  ticks: PlotTick[];
  read: (point: TracePoint) => number | null;
  format: (point: TracePoint) => string;
  guides?: PlotGuide[];
  band?: PlotBand;
  keys?: PlotKeyEntry[];
  isSpare?: boolean;
};

export type PlotMark = {
  at: number;
  label: string;
};

export type PlotView = {
  start: number;
  end: number;
};

export type PlotZoom = {
  view: PlotView | null;
  least: number;
  change: (view: PlotView | null) => void;
};
