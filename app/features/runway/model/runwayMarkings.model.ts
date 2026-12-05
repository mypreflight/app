export type Point = [number, number];

export type Ring = Point[];

export type Segment = [Point, Point];

export type RunwayThreshold = {
  id: string;
  designator: string;
  position: Point;
  designatorPosition: Point;
  inbound: number;
  outbound: number;
};

export type RunwayPlate = {
  thresholds: RunwayThreshold[];
  thresholdBars: Ring[];
  thresholdBands: Ring[];
  thresholdBarWidth: number;
  markings: Ring[];
  paintedCenterline: Segment | null;
};

export type ApproachPath = {
  key: string;
  centerline: Segment;
  ticks: Segment[];
  labels: { key: string; position: Point; text: string }[];
};
