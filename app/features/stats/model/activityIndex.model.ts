export type ActivityTotals = {
  flights: number;
  airborneMinutes: number;
  blockMinutes: number;
};

export type ActivityIndex = {
  onDay: (date: Date) => ActivityTotals;
  between: (from: Date, to: Date) => ActivityTotals;
};
