import { DelayReasonCode, DelayReportStatus, DelayRequest } from "~/features/delay/model/delay.model";
import type { DelayReview } from "~/features/delay/model/delayReview.model";
import { type Flight, FlightStatus } from "~/features/flight/model/flight.model";
import { alanDoe, michaelDoe } from "./fleet";
import { flightFixture } from "./flights";

const FILED_AT = "2026-11-02T10:20:00.000Z";
const alan = { id: alanDoe.id, name: alanDoe.name, pilotLicenseId: "UK-34560", totalFlightTime: 5400 };
const michael = { id: michaelDoe.id, name: michaelDoe.name, pilotLicenseId: "UK-34561", totalFlightTime: 900 };

type ReviewedFlight = Pick<Flight, "id" | "flightNumber" | "pilot">;

function reviewOf(
  changes: ReviewedFlight,
  totalDelayMinutes: number,
  reasons: DelayReasonCode[],
  status: DelayReportStatus,
): DelayReview {
  const flight = Object.assign(flightFixture({ status: FlightStatus.InCruise }), changes);
  const reports = reasons.map((reasonCode, index) => ({
    id: `${changes.id}-${index}`,
    delayMinutes: 5,
    reasonCode,
    freeText: null,
    status,
    reportedBy: { id: alan.id, name: alan.name },
    decidedBy: null,
    rejectionReason: null,
    decidedAt: null,
    createdAt: FILED_AT,
  }));

  return {
    flight,
    delayRequest: new DelayRequest({
      id: `delay-${changes.id}`,
      flightId: changes.id,
      totalDelayMinutes,
      allocatedMinutes: reasons.length * 5,
      isReconciled: false,
      isSettled: status !== DelayReportStatus.Pending,
      createdAt: FILED_AT,
      reports,
    }),
  };
}

export const partlyAllocatedDelay = reviewOf(
  { id: "one", flightNumber: "AA4911", pilot: alan },
  18,
  [DelayReasonCode.AtcStartup, DelayReasonCode.Fuelling],
  DelayReportStatus.Pending,
);

export const allocatedDelay = reviewOf(
  { id: "two", flightNumber: "AA4913", pilot: michael },
  5,
  [DelayReasonCode.TugBroken],
  DelayReportStatus.Pending,
);

export const acceptedDelay = reviewOf(
  { id: "three", flightNumber: "AA4916", pilot: alan },
  10,
  [DelayReasonCode.LoadingError, DelayReasonCode.EnrouteSlot],
  DelayReportStatus.Accepted,
);
