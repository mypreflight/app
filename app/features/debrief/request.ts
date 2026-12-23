export type ApiProfileSamples = {
  offsetMs: number[];
  latitude: number[];
  longitude: number[];
  altitude: number[];
  onGround: boolean[];
  height: number[] | null;
  groundElevation: number[] | null;
  groundSpeed: number[] | null;
  indicatedAirspeed: number[] | null;
  verticalSpeed: number[] | null;
  pitch: number[] | null;
  bank: number[] | null;
  heading: number[] | null;
  gForce: number[] | null;
  gearDown: boolean[] | null;
  flapsHandle: number[] | null;
  onRunway: boolean[] | null;
  slewActive: boolean[] | null;
  simulationRate: number[] | null;
};

export type ApiProfileTouchdown = {
  offsetMs: number;
  verticalSpeed: number;
  pitch: number;
  bank: number;
  heading: number;
  latitude: number;
  longitude: number;
};

export type ApiProfileChunk = {
  startedAt: string;
  receivedAt: string;
  transponderVersion: string;
  simulator: string;
  samples: ApiProfileSamples;
  touchdowns: ApiProfileTouchdown[];
};
