export type Delta =
  | { kind: "noActivity" }
  | { kind: "noBaseline" }
  | { kind: "unchanged" }
  | { kind: "percentage"; direction: "up" | "down"; percent: number }
  | { kind: "absolute"; direction: "up" | "down"; difference: number };
