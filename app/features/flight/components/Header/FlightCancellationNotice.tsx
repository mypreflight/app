import React from "react";
import { CancellationBanner } from "~/features/flight/components/Dashboard/History/Header/CancellationBanner";
import { useFlightCancellation } from "~/features/flight/hooks/useFlightCancellation";

export function FlightCancellationNotice({ flightId }: { flightId: string }) {
  const cancellation = useFlightCancellation(flightId, true);

  return cancellation && <CancellationBanner cancellation={cancellation} />;
}
