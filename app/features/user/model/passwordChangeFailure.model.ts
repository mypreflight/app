export type PasswordChangeFailure =
  | { kind: "field"; field: "currentPassword" | "newPassword"; message: string }
  | { kind: "section"; message: string }
  | { kind: "unavailable"; message: string };
