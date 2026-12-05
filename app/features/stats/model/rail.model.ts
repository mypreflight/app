export type RailMonth = {
  key: string;
  start: Date;
  end: Date;
  blockMinutes: number;
  isJanuary: boolean;
};

export type Rail = {
  from: Date;
  to: Date;
  months: RailMonth[];
  peakBlockMinutes: number;
  years: { year: number; fraction: number }[];
};
