import { isServerFailure, unreachableServiceMessage } from "~/features/auth/lib/serviceFailureMessages";
import type { SimbriefImportStage } from "~/features/flight/lib/simbriefImportSteps";

type FailureReason = {
  statusCode?: number;
  message?: unknown;
};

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
];

function reportedMessage(failure: FailureReason): string | null {
  return typeof failure.message === "string" ? failure.message : null;
}

function findRefusal(failure: FailureReason): Refusal | null {
  const reported = reportedMessage(failure)?.trim().toLowerCase();

  return refusals.find((refusal) => reported?.includes(refusal.reported)) ?? null;
}

export function describeSimbriefImportFailure(reason: unknown): string {
  const failure = (reason ?? {}) as FailureReason;

  if (failure.statusCode === undefined) {
    return unreachableServiceMessage;
  }

  if (failure.statusCode === 502) {
    return "SimBrief didn’t answer. Try again in a moment.";
  }

  if (isServerFailure(failure.statusCode)) {
    return "The import failed on our side. Try again in a moment.";
  }

  const refusal = findRefusal(failure);

  if (refusal) {
    return refusal.message;
  }

  const reported = reportedMessage(failure);

  if (failure.statusCode === 409 && reported !== null) {
    return reported;
  }

  return "The plan couldn’t be imported. Check it in SimBrief and try again.";
}

export function simbriefImportFailureStage(reason: unknown): SimbriefImportStage | null {
  const failure = (reason ?? {}) as FailureReason;

  if (failure.statusCode === 502) {
    return "flightPlan";
  }

  return findRefusal(failure)?.stage ?? null;
}
