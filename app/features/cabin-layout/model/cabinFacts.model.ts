import type { CabinClass, CabinDefinition } from "~/features/cabin-layout/model/cabinLayout.model";

export type CabinFacts = {
  cabin: CabinClass;
  definition: CabinDefinition | null;
  seats: number;
  rows: string;
  abreast: number | null;
  dispute: CabinDispute | null;
};

export type CabinDispute = {
  seats: number;
  rows: string;
};
