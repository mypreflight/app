import type { BlockEventKey } from "~/features/flight/model/blockEvents.model";

export type BlockEventRecord = {
  key: BlockEventKey;
  label: string;
  actual: Date | null;
  scheduled: Date;
  deltaMinutes: number | null;
};

export type Punctuality = { kind: "on_time" } | { kind: "late"; minutes: number } | { kind: "early"; minutes: number };

export type FuelRecord = {
  burned: number | null;
  plannedTrip: number | null;
  deltaTonnes: number | null;
};
