import { PILOT_LICENSE_LENGTH, type PilotLookup, PilotLookupKind } from "~/features/user/model/pilotLookup.model";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// An email address names the pilot by the address they sign in with; anything else is a license ID,
// looked up once all of its characters are in.
export function toPilotLookup(input: string): PilotLookup | null {
  const value = input.trim();

  if (value.includes("@")) {
    return EMAIL_PATTERN.test(value) ? { kind: PilotLookupKind.Email, value } : null;
  }

  return value.length === PILOT_LICENSE_LENGTH ? { kind: PilotLookupKind.License, value: value.toUpperCase() } : null;
}

type FailureReason = {
  statusCode?: number;
};

export function describePilotLookupFailure(reason: unknown, kind: PilotLookupKind): string {
  if (typeof reason === "object" && reason !== null && !Array.isArray(reason)) {
    const { statusCode } = reason as FailureReason;
    if (statusCode === 400) {
      return kind === PilotLookupKind.Email
        ? "Enter the pilot’s email address, such as pilot@example.com"
        : "Enter the pilot’s 8-character license ID, such as UK-12345";
    }
  }
  if (Array.isArray(reason) && reason.length === 0) {
    return kind === PilotLookupKind.Email
      ? "No pilot signs in with this email address. Check it with the pilot"
      : "No pilot holds this license ID. Check the ID with the pilot";
  }
  return "Pilot lookup failed. Enter it again to try again";
}
