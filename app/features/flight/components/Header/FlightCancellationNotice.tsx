import React from "react";
import { CancellationBanner } from "~/features/flight/components/Dashboard/History/Header/CancellationBanner";
import { useFlightCancellation } from "~/features/flight/hooks/useFlightCancellation";

type Props = {
  flightId: string;
};

export function FlightCancellationNotice({ flightId }: Props) {
  const cancellation = useFlightCancellation(flightId, true);

  return cancellation && <CancellationBanner cancellation={cancellation} />;
}
