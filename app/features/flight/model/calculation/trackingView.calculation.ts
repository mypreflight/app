import { isBeforeOffBlock } from "~/features/flight/model/calculation/flightPhase.calculation";
import { FlightStatus } from "~/features/flight/model/flight.model";
import { type RouteMilestones, TrackingView } from "~/features/flight/model/trackingView.model";
import { MINUTE_MS } from "~/shared/lib/time";

/** Oceanic opens this long before the first oceanic fix, while there is still time to prepare for it. */
const OCEANIC_LEAD_MS = 30 * MINUTE_MS;

function airborneView({ oceanicEntry, oceanicExit, topOfDescent }: RouteMilestones, now: Date): TrackingView {
  if (topOfDescent !== null && now >= topOfDescent) {
    return TrackingView.Approach;
  }

  const isOceanic =
    oceanicEntry !== null &&
    oceanicExit !== null &&
    now.getTime() >= oceanicEntry.getTime() - OCEANIC_LEAD_MS &&
    now <= oceanicExit;

  return isOceanic ? TrackingView.Oceanic : TrackingView.Cruise;
}

/** The view the flight is in now. Taxi in stays until the flight is closed, and the debrief follows for whoever may read it. */
export function currentTrackingView(
  status: FlightStatus,
  milestones: RouteMilestones,
  readsDebrief: boolean,
  now: Date,
): TrackingView {
  if (isBeforeOffBlock(status)) {
    return TrackingView.Preflight;
  }

  switch (status) {
    case FlightStatus.TaxiingOut:
      return TrackingView.TaxiOut;
    case FlightStatus.InCruise:
      return airborneView(milestones, now);
    case FlightStatus.TaxiingIn:
    case FlightStatus.OnBlock:
    case FlightStatus.OffboardingStarted:
    case FlightStatus.OffboardingFinished:
      return TrackingView.TaxiIn;
    default:
      return readsDebrief ? TrackingView.Debrief : TrackingView.TaxiIn;
  }
}

const VIEW_ORDER = Object.values(TrackingView);

/** The views this flight has, in the order a crew lives them. */
export function offeredTrackingViews(hasOceanicSector: boolean): TrackingView[] {
  return VIEW_ORDER.filter((view) => view !== TrackingView.Oceanic || hasOceanicSector);
}
