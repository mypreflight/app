import { isInFlightStatus } from "~/features/flight/model/calculation/flight.calculation";
import { type Flight, type FlightPathElement, FlightStatus } from "~/features/flight/model/flight.model";
import type { FlightPhase, FlightProgress } from "~/features/flight/model/flightProgress.model";
import { distanceInNauticalMiles } from "~/shared/lib/greatCircle";

const ARRIVED_STATUSES = [
  FlightStatus.OnBlock,
  FlightStatus.OffboardingStarted,
  FlightStatus.OffboardingFinished,
  FlightStatus.Closed,
];

export function computeFlightProgress(flight: Flight, path: FlightPathElement[]): FlightProgress {
  const departure = flight.departureAirport.location;
  const destination = flight.destinationAirport.location;
  const totalNm = distanceInNauticalMiles(departure, destination);

  const { scheduled, estimated, actual } = flight.timesheet;
  const departureDate = actual?.offBlockTime ?? estimated?.offBlockTime ?? scheduled.offBlockTime;
  const arrivalDate = actual?.onBlockTime ?? estimated?.onBlockTime ?? scheduled.onBlockTime;

  let phase: FlightPhase = "preflight";
  if (ARRIVED_STATUSES.includes(flight.status)) phase = "arrived";
  else if (isInFlightStatus(flight.status)) phase = "enroute";

  const lastPosition = path[path.length - 1];
  const hasLivePosition = Boolean(lastPosition);

  if (phase === "arrived") {
    return {
      phase,
      fraction: 1,
      totalNm,
      flownNm: totalNm,
      remainingNm: 0,
      departureDate,
      arrivalDate,
      hasLivePosition,
    };
  }

  if (phase === "enroute" && lastPosition) {
    const flownNm = distanceInNauticalMiles(departure, lastPosition);
    const remainingNm = distanceInNauticalMiles(lastPosition, destination);
    const covered = flownNm + remainingNm;
    const fraction = covered > 0 ? Math.min(1, Math.max(0, flownNm / covered)) : 0;
    return { phase, fraction, totalNm, flownNm, remainingNm, departureDate, arrivalDate, hasLivePosition };
  }

  return { phase, fraction: 0, totalNm, flownNm: 0, remainingNm: totalNm, departureDate, arrivalDate, hasLivePosition };
}
