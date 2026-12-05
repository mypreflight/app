export type DeviceSignInStep = "lookup" | "approve" | "decline";

export type DeviceSignInFailure = { kind: "gone" } | { kind: "failed"; message: string };
