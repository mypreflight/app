export type TimingMilestone = {
  at: Date;
  offsetSeconds: number;
};

export type FlightTiming = {
  takeoff: Date;
  topOfClimb: TimingMilestone | null;
  cruiseSeconds: number | null;
  topOfDescent: TimingMilestone | null;
};
