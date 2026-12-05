import { isServerFailure } from "~/features/auth/model/calculation/serviceFailure.calculation";
import { unreachableServiceMessage } from "~/features/auth/model/serviceFailure.model";
import { findRefusal, reportedMessage } from "~/features/flight/model/calculation/simbriefImportFailure.calculation";
import type { FailureReason } from "~/features/flight/model/simbriefImportFailure.model";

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
