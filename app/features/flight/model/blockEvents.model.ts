export type BlockEventKey = "offBlockTime" | "takeoffTime" | "arrivalTime" | "onBlockTime";

export type TimeProvenance = "actual" | "estimated" | "scheduled";

export type BlockEvent = {
  key: BlockEventKey;
  label: string;
  time: Date;
  provenance: TimeProvenance;
  delayMinutes: number | null;
  position: number;
};

export const BLOCK_EVENTS: { key: BlockEventKey; label: string }[] = [
  { key: "offBlockTime", label: "Off-block" },
  { key: "takeoffTime", label: "Takeoff" },
  { key: "arrivalTime", label: "Arrival" },
  { key: "onBlockTime", label: "On-block" },
];

export type ResolvedBlockTime = {
  time: Date;
  provenance: TimeProvenance;
  scheduled: Date;
};

export type BlockTimeSummary = {
  minutes: number;
  scheduledMinutes: number;
  provenance: TimeProvenance;
};

export type ReachedLeg = {
  from: BlockEvent | null;
  to: BlockEvent | null;
};
