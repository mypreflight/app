import type { TransponderStatus } from "~/features/flight/model/transponderStatus.model";
import type { ApiTransponderStatusResponse } from "~/features/flight/request";

export function parseTransponderStatus(response: ApiTransponderStatusResponse, receivedAt: Date): TransponderStatus {
  return {
    flightId: response.flightId,
    simulator: response.simulator,
    gsx: response.gsx,
    localFeedPort: response.localFeedPort ?? null,
    seenAt: new Date(receivedAt.getTime() - response.ageSeconds * 1000),
  };
}
