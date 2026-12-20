export enum BriefingPhase {
  Preflight = "preflight",
  EnRoute = "en-route",
  Arrival = "arrival",
}

export const BRIEFING_PHASES: BriefingPhase[] = [BriefingPhase.Preflight, BriefingPhase.EnRoute, BriefingPhase.Arrival];

export enum BriefingDocument {
  NavLog = "nav-log",
  Ofp = "ofp",
  Fuel = "fuel",
  RunwayAnalysis = "runway-analysis",
  Notoc = "notoc",
  Pil = "pil",
  Cargo = "cargo",
  Crew = "crew",
  Timesheet = "timesheet",
  Activity = "activity",
  Delay = "delay",
  Emergencies = "emergencies",
}

export type BriefingLocation = {
  phase: BriefingPhase | null;
  document: BriefingDocument | null;
};

export type PhaseState = "done" | "now" | "next";

export const DOCUMENT_PARAM = "document";

export const NO_PASSENGERS = "Cargo flights have no passenger list.";

export const SIMBRIEF_ONLY = "Available for flights planned with SimBrief.";
