export enum PilotLookupKind {
  License = "license",
  Email = "email",
}

export type PilotLookup = {
  kind: PilotLookupKind;
  value: string;
};

export const PILOT_LICENSE_LENGTH = 8;

export const PILOT_EMAIL_LOOKUP_DELAY_MS = 400;
