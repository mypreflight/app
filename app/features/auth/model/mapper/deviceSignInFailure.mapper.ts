import type { DeviceSignInFailure, DeviceSignInStep } from "~/features/auth/model/deviceSignInFailure.model";
import { unreachableServiceMessage } from "~/features/auth/model/serviceFailure.model";

const temporaryFailureMessages: Record<DeviceSignInStep, string> = {
  lookup: "Couldn’t check this code right now. Try again in a moment.",
  approve: "Couldn’t approve the sign-in right now. Try again in a moment.",
  decline: "Couldn’t decline the sign-in right now. Try again in a moment.",
};

export function describeDeviceSignInFailure(reason: unknown, step: DeviceSignInStep): DeviceSignInFailure {
  const statusCode = (reason as { statusCode?: number } | null)?.statusCode;

  if (statusCode === 404 || statusCode === 400) {
    return { kind: "gone" };
  }

  if (statusCode === undefined) {
    return { kind: "failed", message: unreachableServiceMessage };
  }

  return { kind: "failed", message: temporaryFailureMessages[step] };
}
