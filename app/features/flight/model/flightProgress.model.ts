export type FlightPhase = "preflight" | "enroute" | "arrived";

export type FlightProgress = {
  phase: FlightPhase;
  fraction: number;
  totalNm: number;
  flownNm: number;
  remainingNm: number;
  departureDate: Date;
  arrivalDate: Date;
  hasLivePosition: boolean;
};
