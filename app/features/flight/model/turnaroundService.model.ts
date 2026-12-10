export enum TurnaroundService {
  Refueling = "refueling",
  Catering = "catering",
  Jetway = "jetway",
  Stairs = "stairs",
  Gpu = "gpu",
  Deicing = "deicing",
  Water = "water",
  Lavatory = "lavatory",
  Cleaning = "cleaning",
  Pushback = "pushback",
}

export enum TurnaroundServiceState {
  Requested = "requested",
  Performing = "performing",
  Completed = "completed",
  Bypassed = "bypassed",
}

export type TurnaroundServiceChange = {
  service: TurnaroundService;
  state: TurnaroundServiceState;
  operator: string | null;
};
