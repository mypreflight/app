export type EmailChangeFailure =
  | { kind: "field"; field: "newEmail" | "currentPassword"; message: string }
  | { kind: "section"; message: string }
  | { kind: "unavailable"; message: string };
