export type Granularity = "day" | "week" | "month";

export type Bucket = {
  label: string;
  current: number;
  previous: number;
  currentLabel: string;
  previousLabel: string;
  isFuture: boolean;
};
