import { PlotTone } from "~/features/debrief/model/plot.model";

type ToneClasses = {
  stroke: string;
  fill: string;
  area: string;
  swatch: string;
};

export const PLOT_TONES: Record<PlotTone, ToneClasses> = {
  [PlotTone.Vertical]: {
    stroke: "stroke-indigo-500",
    fill: "fill-indigo-500",
    area: "fill-indigo-500/12 dark:fill-indigo-500/20",
    swatch: "bg-indigo-500",
  },
  [PlotTone.Speed]: {
    stroke: "stroke-pink-600 dark:stroke-pink-500",
    fill: "fill-pink-600 dark:fill-pink-500",
    area: "fill-pink-600/10 dark:fill-pink-500/20",
    swatch: "bg-pink-600 dark:bg-pink-500",
  },
  [PlotTone.Sideways]: {
    stroke: "stroke-sky-600",
    fill: "fill-sky-600",
    area: "fill-sky-600/12 dark:fill-sky-600/25",
    swatch: "bg-sky-600",
  },
  [PlotTone.Attitude]: {
    stroke: "stroke-teal-500",
    fill: "fill-teal-500",
    area: "fill-teal-500/12 dark:fill-teal-500/20",
    swatch: "bg-teal-500",
  },
  [PlotTone.Load]: {
    stroke: "stroke-amber-600",
    fill: "fill-amber-600",
    area: "fill-amber-600/12 dark:fill-amber-600/25",
    swatch: "bg-amber-600",
  },
};
