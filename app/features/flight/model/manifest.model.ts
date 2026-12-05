import type { CabinClass } from "~/features/cabin-layout/model/cabinLayout.model";

export type ManifestTally = {
  booked: number;
  boarded: number;
  noShow: number;
};

export type LayoutMismatch = {
  drawnFor: string;
  flying: string;
};

export type LoadsheetHeadcount = {
  label: string;
  passengers: number;
};

export type CabinTally = {
  cabin: CabinClass;
  boarded: number;
  seats: number | null;
};
