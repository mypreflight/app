import type { LatLngTuple } from "leaflet";
import type { TimeProvenance } from "~/features/flight/model/blockEvents.model";
import type { Flight } from "~/features/flight/model/flight.model";
import type { HistoryOperator } from "~/features/flight/model/flightHistory.model";
import type { RotationLeg } from "~/features/rotation/model/rotation.model";

export type LegStage = "flown" | "flying" | "planned" | "cancelled";

export type LegTime = {
  time: Date;
  provenance: TimeProvenance;
  scheduled: Date;
};

export type FlownLegRecord = {
  offBlock: Date | null;
  onBlock: Date | null;
  path: LatLngTuple[] | null;
  operator: HistoryOperator;
};

export type FlownLegs = ReadonlyMap<string, FlownLegRecord>;

export type FlownLegsStatus = "loading" | "ready" | "failed";

export type LegInProgress = Pick<Flight, "id" | "timesheet">;

export type TimedLeg = {
  leg: RotationLeg;
  stage: LegStage;
  offBlock: LegTime;
  onBlock: LegTime;
  blockMinutes: number;
  path: LatLngTuple[] | null;
};

export type TimelineBar = {
  legId: string;
  flightNumber: string;
  fromIata: string;
  toIata: string;
  stage: LegStage;
  at: number;
  span: number;
  scheduledAt: number;
  scheduledSpan: number;
  flownShare: number;
  blockMinutes: number;
  offBlock: LegTime;
  onBlock: LegTime;
};

export type TimelineStop = {
  key: string;
  iataCode: string;
  at: number;
  span: number;
  minutes: number;
};

export type TimelineStation = {
  key: string;
  iataCode: string;
  at: number;
  edge: "start" | "middle" | "end";
};

export type TimelineMark = {
  at: number;
  label: string;
};

export type RotationTimeline = {
  bars: TimelineBar[];
  stops: TimelineStop[];
  stations: TimelineStation[];
  hours: TimelineMark[];
  days: TimelineMark[];
  now: number | null;
};

export type RotationTotals = {
  legCount: number;
  flownCount: number;
  blockMinutes: number;
  scheduledBlockMinutes: number;
  flownBlockMinutes: number;
  outToInMinutes: number | null;
  isActual: boolean;
};

export type TimelineSize = "hero" | "row";

export const TIMELINE_HOUR_STEPS = [1, 2, 3, 6, 12, 24];

export const TIMELINE_HOUR_ROOM = 56;

export type NextBlockEvent = {
  label: string;
  route: string;
  time: Date;
};

export const CERTAINTY_PREFIX: Record<TimeProvenance, string> = {
  actual: "",
  estimated: "Est. ",
  scheduled: "Sched. ",
};
