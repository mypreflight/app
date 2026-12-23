import type { MapIntent, MapView } from "~/app-state/useMapSettings";
import { isBeforeOffBlock } from "~/features/flight/model/calculation/flightPhase.calculation";
import { FlightStatus } from "~/features/flight/model/flight.model";
import { TrackingView, WHOLE_ROUTE } from "~/features/flight/model/trackingView.model";

type ActiveEnd = "departure" | "destination";

function airport(end: ActiveEnd): MapView {
  return { centerOn: end, autoCenter: true };
}

export function automaticTrackingView(status: FlightStatus): TrackingView {
  return isBeforeOffBlock(status) ? TrackingView.Briefing : TrackingView.Tracking;
}

export function trackingMapIntent(status: FlightStatus): MapIntent {
  if (isBeforeOffBlock(status)) {
    return { label: "Departure stand", view: airport("departure") };
  }

  switch (status) {
    case FlightStatus.TaxiingOut:
      return { label: "Taxi out", view: airport("departure") };
    case FlightStatus.InCruise:
      return { label: "Cruise", view: WHOLE_ROUTE };
    case FlightStatus.TaxiingIn:
      return { label: "Taxi in", view: airport("destination") };
    default:
      return { label: "Arrival stand", view: airport("destination") };
  }
}
