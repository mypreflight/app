import type { ActivityTotals } from "~/features/stats/model/activityIndex.model";

export type HeatmapDay = {
  key: string;
  date: Date;
  totals: ActivityTotals;
  level: number;
  inRange: boolean;
  isFuture: boolean;
};

export type HeatmapColumn = {
  key: string;
  days: HeatmapDay[];
  monthLabel: string | null;
};

export type Heatmap = {
  label: string;
  columns: HeatmapColumn[];
  flights: number;
  blockMinutes: number;
  airborneMinutes: number;
  busiestBlockMinutes: number;
  daysFlown: number;
};

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
