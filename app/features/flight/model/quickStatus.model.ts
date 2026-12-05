export enum AocStatus {
  Connected = "connected",
  Connecting = "connecting",
  Error = "error",
}

export enum AdsbSignal {
  Online = "online",
  Offline = "offline",
  NoSignal = "no_signal",
}

export enum TransponderLink {
  Online = "online",
  Offline = "offline",
  NoSignal = "no_signal",
}

export enum SimulatorLink {
  Connected = "connected",
  Disconnected = "disconnected",
  Unknown = "unknown",
}

export enum GsxLink {
  Connected = "connected",
  NotFound = "not_found",
  Unsupported = "unsupported",
  Off = "off",
  Unknown = "unknown",
}
