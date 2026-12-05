import type { DisplayMode, MapIntent, MapView } from "~/app-state/useMapSettings";
import { isBeforeOffBlock } from "~/features/flight/model/calculation/flightPhase.calculation";
import { FlightStatus } from "~/features/flight/model/flight.model";
import { TrackingView, WHOLE_ROUTE } from "~/features/flight/model/trackingView.model";

type ActiveEnd = "departure" | "destination";

function apron(end: ActiveEnd, gateDisplay: DisplayMode): MapView {
  return {
    centerOn: end,
    autoCenter: true,
    runwayDisplay: "all",
    terminalDisplay: "assigned",
    gateDisplay,
    parkingPositionDisplay: "assigned",
  };
}

function runways(end: ActiveEnd): MapView {
  return {
    centerOn: end,
    autoCenter: true,
    runwayDisplay: "all",
    terminalDisplay: "none",
    gateDisplay: "none",
    parkingPositionDisplay: "none",
  };
}

export function automaticTrackingView(status: FlightStatus): TrackingView {
  return isBeforeOffBlock(status) ? TrackingView.Briefing : TrackingView.Tracking;
}

export function trackingMapIntent(status: FlightStatus): MapIntent {
  if (isBeforeOffBlock(status)) {
    return { label: "Departure stand", view: apron("departure", "assigned") };
  }

  switch (status) {
    case FlightStatus.TaxiingOut:
      return { label: "Taxi out", view: runways("departure") };
    case FlightStatus.InCruise:
      return { label: "Cruise", view: WHOLE_ROUTE };
    case FlightStatus.TaxiingIn:
      return { label: "Taxi in", view: apron("destination", "none") };
    default:
      return { label: "Arrival stand", view: apron("destination", "assigned") };
  }
}
