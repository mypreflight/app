import type { SimbriefAirport, SimbriefFlight } from "~/features/user";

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

function airportCode(airport: SimbriefAirport): string {
  return airport.iataCode ?? airport.icaoCode;
}

function aircraftDetail(plan: SimbriefFlight | null): string | null {
  return plan?.aircraft.registration ?? plan?.aircraft.type ?? null;
}

function routeDetail(plan: SimbriefFlight | null): string | null {
  return plan === null ? null : `${airportCode(plan.origin)} → ${airportCode(plan.destination)}`;
}

export function simbriefImportSteps(plan: SimbriefFlight | null): SimbriefImportStep[] {
  return [
    {
      stage: "flightPlan",
      label: "Retrieving the OFP from SimBrief",
      detail: plan?.callsign || null,
      paceMs: 1600,
    },
    { stage: "aircraft", label: "Verifying the operator and aircraft", detail: aircraftDetail(plan), paceMs: 900 },
    { stage: "airports", label: "Importing the airports and alternates", detail: routeDetail(plan), paceMs: 1100 },
    { stage: "loadsheet", label: "Issuing the preliminary loadsheet", detail: null, paceMs: 800 },
    { stage: "route", label: "Loading the route, runways and NOTAMs", detail: null, paceMs: 1300 },
    { stage: "passengers", label: "Generating the passenger manifest", detail: null, paceMs: 1000 },
    { stage: "cargo", label: "Building the cargo manifest", detail: null, paceMs: 900 },
    { stage: "checkIn", label: "Checking you in", detail: null, paceMs: null },
  ];
}

export function simbriefImportStepIndex(steps: SimbriefImportStep[], stage: SimbriefImportStage | null): number | null {
  const index = steps.findIndex((step) => step.stage === stage);

  return index === -1 ? null : index;
}
