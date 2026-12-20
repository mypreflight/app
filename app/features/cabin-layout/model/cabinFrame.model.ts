import type { CabinClass, PositionedSeat } from "~/features/cabin-layout/model/cabinLayout.model";

export type CabinOrientation = "horizontal" | "vertical";

export type CabinLetter = {
  letter: string;
  across: number;
};

export type CabinSection = {
  cabin: CabinClass;
  firstRow: string;
  lastRow: string;
  seats: PositionedSeat[];
  letters: CabinLetter[];
  gutterStart: number;
  contentStart: number;
  contentLength: number;
  sourceStart: number;
};

export type CabinFrame = {
  length: number;
  width: number;
  acrossOrigin: number;
  noseLength: number;
  tailLength: number;
  gutter: number;
  rowCount: number;
  sections: CabinSection[];
};
