export type SimbriefImportStage =
  | "flightPlan"
  | "aircraft"
  | "airports"
  | "loadsheet"
  | "route"
  | "passengers"
  | "cargo"
  | "checkIn";

export type SimbriefImportStep = {
  stage: SimbriefImportStage;
  label: string;
  detail: string | null;
  paceMs: number | null;
};
