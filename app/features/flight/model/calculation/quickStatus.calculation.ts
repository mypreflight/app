import type { FlightConnectionStatus } from "~/features/flight/events.socket";
import { FlightStatus } from "~/features/flight/model/flight.model";
import {
  AdsbSignal,
  AocStatus,
  GsxLink,
  SimulatorLink,
  TransponderLink,
} from "~/features/flight/model/quickStatus.model";
import {
  GsxConnection,
  SimulatorConnection,
  TRANSPONDER_STALE_AFTER_MS,
  type TransponderStatus,
} from "~/features/flight/model/transponderStatus.model";

const AOC_STATES: Record<FlightConnectionStatus, AocStatus> = {
  live: AocStatus.Connected,
  connecting: AocStatus.Connecting,
  reconnecting: AocStatus.Connecting,
  lost: AocStatus.Error,
};

const SIMULATOR_LINKS: Record<SimulatorConnection, SimulatorLink> = {
  [SimulatorConnection.Connected]: SimulatorLink.Connected,
  [SimulatorConnection.Disconnected]: SimulatorLink.Disconnected,
};

const GSX_LINKS: Record<GsxConnection, GsxLink> = {
  [GsxConnection.Connected]: GsxLink.Connected,
  [GsxConnection.Searching]: GsxLink.NotFound,
  [GsxConnection.Unsupported]: GsxLink.Unsupported,
  [GsxConnection.Off]: GsxLink.Off,
};

const AFTER_ON_BLOCK = new Set<FlightStatus>([
  FlightStatus.OnBlock,
  FlightStatus.OffboardingStarted,
  FlightStatus.OffboardingFinished,
  FlightStatus.Closed,
]);

export function aocStatus(connection: FlightConnectionStatus): AocStatus {
  return AOC_STATES[connection];
}

export function adsbSignal(status: FlightStatus, hasFinalLoadsheet: boolean, hasSignal: boolean): AdsbSignal {
  if (hasSignal) {
    return AdsbSignal.Online;
  }

  if (!hasFinalLoadsheet || AFTER_ON_BLOCK.has(status)) {
    return AdsbSignal.NoSignal;
  }

  return AdsbSignal.Offline;
}

export function transponderLink(status: TransponderStatus | null, aoc: AocStatus, now: Date): TransponderLink {
  if (status === null || aoc !== AocStatus.Connected) {
    return TransponderLink.NoSignal;
  }

  return now.getTime() - status.seenAt.getTime() < TRANSPONDER_STALE_AFTER_MS
    ? TransponderLink.Online
    : TransponderLink.Offline;
}

export function simulatorLink(status: TransponderStatus | null, link: TransponderLink): SimulatorLink {
  return status === null || link !== TransponderLink.Online ? SimulatorLink.Unknown : SIMULATOR_LINKS[status.simulator];
}

export function gsxLink(status: TransponderStatus | null, link: TransponderLink): GsxLink {
  return status === null || link !== TransponderLink.Online ? GsxLink.Unknown : GSX_LINKS[status.gsx];
}
