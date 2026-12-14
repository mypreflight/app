import type { FailureReason } from "~/features/flight/model/simbriefImportFailure.model";
import type { SimbriefImportStage } from "~/features/flight/model/simbriefImportSteps.model";

type Refusal = {
  reported: string;
  message: string;
  stage: SimbriefImportStage;
};

const refusals: Refusal[] = [
  {
    reported: "has not connected simbrief id",
    message: "Add your SimBrief ID in your account first.",
    stage: "flightPlan",
  },
  {
    reported: "simbrief account with given id does not exist",
    message: "SimBrief doesn’t recognise your SimBrief ID. Check it in your account.",
    stage: "flightPlan",
  },
  {
    reported: "operator with given icao code not found",
    message: "MyPreflight doesn’t have this plan’s airline yet.",
    stage: "aircraft",
  },
  {
    reported: "airframe with given type not found",
    message: "MyPreflight doesn’t support this plan’s aircraft type yet.",
    stage: "aircraft",
  },
  {
    reported: "does not name the aircraft registration and type",
    message: "The plan has no aircraft registration or type. Add them in SimBrief, generate the plan again and retry.",
    stage: "aircraft",
  },
  {
    reported: "flight is already in progress",
    message: "Close your current flight before importing another plan.",
    stage: "flightPlan",
  },
  {
    reported: "your settings refuse a plan with more passengers than seats",
    message:
      "Your flight plan in SimBrief defines more passengers than the real aircraft carries, and you turned on SimBrief pax validation. Go to SimBrief, edit the flight plan to reduce the number of passengers, and import it here again.",
    stage: "aircraft",
  },
];

const awaitsSeatAcceptanceReport = "accept the plan to import it";

export function reportedMessage(failure: FailureReason): string | null {
  return typeof failure.message === "string" ? failure.message : null;
}

export function findRefusal(failure: FailureReason): Refusal | null {
  const reported = reportedMessage(failure)?.trim().toLowerCase();

  return refusals.find((refusal) => reported?.includes(refusal.reported)) ?? null;
}

export function awaitsSeatAcceptance(reason: unknown): boolean {
  const failure = (reason ?? {}) as FailureReason;

  return (
    failure.statusCode === 409 && Boolean(reportedMessage(failure)?.toLowerCase().includes(awaitsSeatAcceptanceReport))
  );
}

export function simbriefImportFailureStage(reason: unknown): SimbriefImportStage | null {
  const failure = (reason ?? {}) as FailureReason;

  if (failure.statusCode === 502) {
    return "flightPlan";
  }

  return findRefusal(failure)?.stage ?? null;
}
