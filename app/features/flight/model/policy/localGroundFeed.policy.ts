import {
  GsxConnection,
  TRANSPONDER_STALE_AFTER_MS,
  type TransponderStatus,
} from "~/features/flight/model/transponderStatus.model";

export function canReadLocalGroundFeed(
  viewerIsCaptain: boolean,
  status: TransponderStatus | null,
  flightId: string | null,
  isGroundHandlingRunning: boolean,
  now: Date,
): boolean {
  return (
    viewerIsCaptain &&
    isGroundHandlingRunning &&
    status !== null &&
    status.flightId === flightId &&
    now.getTime() - status.seenAt.getTime() < TRANSPONDER_STALE_AFTER_MS &&
    status.gsx === GsxConnection.Connected &&
    status.localFeedPort !== null
  );
}
