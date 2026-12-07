export type RunwayLamp = { x: number; y: number; radius: number };

export type ThresholdMarking = {
  paved: boolean;
  pavement: string;
  paint: string;
  edgeLamps: RunwayLamp[];
  thresholdLamps: RunwayLamp[];
};
