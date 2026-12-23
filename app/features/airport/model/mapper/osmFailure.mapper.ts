import {
  type AirportOsmUpdateFailure,
  OsmPullFailureReason,
  type OsmPullProgress,
} from "~/features/airport/model/airport.model";
import type { ErrorResponse } from "~/shared/api/api.service";

function asResponse(error: unknown): ErrorResponse<unknown> | undefined {
  return error as ErrorResponse<unknown> | undefined;
}

/**
 * Words a background read that ended without a pull to review. An idle read with nothing held was lost on the
 * way, which happens when the API restarts mid-read.
 */
export function describeOsmPullFailure(state: OsmPullProgress, icaoCode: string): string {
  switch (state.failure?.reason) {
    case OsmPullFailureReason.AerodromeNotFound:
      return `OpenStreetMap holds no aerodrome under ${icaoCode}.`;
    case OsmPullFailureReason.TooLarge:
      return `OpenStreetMap holds more for ${icaoCode} than one read can return.`;
    case OsmPullFailureReason.Unavailable:
      return (state.attempt ?? 1) > 1
        ? `OpenStreetMap could not be reached in ${state.attempt} tries. Try again in a few minutes.`
        : "OpenStreetMap could not be reached. Try again in a few minutes.";
    default:
      return "The read stopped before OpenStreetMap answered. Pull the data again.";
  }
}

export function describeOsmUpdateFailure(failure: AirportOsmUpdateFailure, icaoCode: string): string {
  switch (failure.reason) {
    case OsmPullFailureReason.AerodromeNotFound:
      return `OpenStreetMap holds no aerodrome under ${icaoCode}, so the import stopped.`;
    case OsmPullFailureReason.TooLarge:
      return `OpenStreetMap holds more for ${icaoCode} than one read can return, so the import stopped.`;
    case OsmPullFailureReason.Unavailable:
      return "OpenStreetMap could not be reached on any try, so the import stopped.";
  }
}

export function describeOsmStartFailure(error: unknown): string {
  const response = asResponse(error);

  switch (response?.statusCode) {
    case 403:
      return "Reading OpenStreetMap for an airport is limited to operations.";
    default:
      return response?.message ?? "OpenStreetMap could not be read.";
  }
}

export function describeOsmPushFailure(error: unknown): string {
  const response = asResponse(error);

  switch (response?.statusCode) {
    case 403:
      return "Applying OpenStreetMap changes is limited to operations.";
    case 409:
      return "The pull held for this airport has expired. Pull the data again before applying.";
    default:
      return response?.message ?? "The selected changes could not be applied.";
  }
}

export function describeMissingGroundDetail(reason: OsmPullFailureReason | null): string {
  switch (reason) {
    case OsmPullFailureReason.AerodromeNotFound:
      return "OpenStreetMap holds no ground detail for this airport. The rest can still be applied.";
    case OsmPullFailureReason.TooLarge:
      return "OpenStreetMap holds more ground detail here than one read can return. The rest can still be applied.";
    case OsmPullFailureReason.Unavailable:
      return "The ground detail could not be read. Apply the rest now, or pull fresh data to try again.";
    case null:
      return "This pull holds no ground detail. Pull fresh data to read it too.";
  }
}
