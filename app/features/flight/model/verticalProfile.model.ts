export type ProfileSample = {
  index: number;
  time: number;
  altitude: number | null;
  groundSpeed: number | null;
};

export type ProfileDomain = {
  start: number;
  end: number;
  ceiling: number;
  topSpeed: number;
};

export type PlannedPoint = {
  time: number;
  altitude: number;
};

export type ProfileWindow = {
  start: number;
  end: number;
};

export type ProfileExtremes = {
  altitude: number | null;
  groundSpeed: number | null;
};
