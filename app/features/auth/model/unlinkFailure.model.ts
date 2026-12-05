export type UnlinkProvider = "Google" | "Discord";

export type UnlinkFailure =
  | { kind: "password"; message: string }
  | { kind: "blocked"; message: string }
  | { kind: "absent" }
  | { kind: "section"; message: string };
