export type CabinLayoutDisagreement =
  | { kind: "airline"; layout: string; aircraft: string }
  | { kind: "aircraftType"; layout: string; aircraft: string | null };
