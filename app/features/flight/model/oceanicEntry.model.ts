/** When the flight enters the ocean: the plan's time, until the pilot says otherwise. */
export type OceanicEntry = {
  fix: string;
  at: Date;
  planned: Date;
  isSetByPilot: boolean;
};

/** Stored with its flight, so another flight never shows this one's time. */
export type StoredEntryTime = {
  flightId: string;
  at: string;
};
