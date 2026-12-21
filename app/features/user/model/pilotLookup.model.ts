export enum PilotLookupKind {
  License = "license",
  Email = "email",
}

export type PilotLookup = {
  kind: PilotLookupKind;
  value: string;
};

// Two letters, a dash and five digits, as the API stores a pilot license ID
export const PILOT_LICENSE_PATTERN = /^[A-Za-z]{2}-\d{5}$/;

export const PILOT_EMAIL_LOOKUP_DELAY_MS = 400;
