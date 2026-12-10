export enum SimulatorConnection {
  Connected = "connected",
  Disconnected = "disconnected",
}

export enum GsxConnection {
  Connected = "connected",
  Searching = "searching",
  Unsupported = "unsupported",
  Off = "off",
}

export type TransponderStatus = {
  flightId: string;
  simulator: SimulatorConnection;
  gsx: GsxConnection;
  localFeedPort: number | null;
  seenAt: Date;
};

export const TRANSPONDER_STALE_AFTER_MS = 45_000;

export const TRANSPONDER_CLOCK_TICK_MS = 5_000;
