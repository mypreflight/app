import { useAuth } from "~/app-state/useAuth";
import { BriefingDocumentButtons } from "~/features/flight/components/Briefing/BriefingDocumentButtons";
import { FlightPlanRevisionReview } from "~/features/flight/components/Briefing/FlightPlanRevisionReview";
import { PreflightBriefing } from "~/features/flight/components/Briefing/PreflightBriefing";
import { FlightPhaseCard } from "~/features/flight/components/Dashboard/Tracking/Progress/FlightPhaseCard";
import type { TrackingPageProps } from "~/features/flight/components/Dashboard/Tracking/View/trackingPage";
import { useFlightDocuments } from "~/features/flight/hooks/useFlightDocuments";
import { useTrackedFlight } from "~/features/flight/hooks/useTrackedFlight";
import type { TrackingViewState } from "~/features/flight/hooks/useTrackingView";
import { BriefingDocument, NO_PASSENGERS } from "~/features/flight/model/briefingDocument.model";
import { FlightServiceType, FlightSource, type FlightStatus } from "~/features/flight/model/flight.model";
import { FLIGHT_PLAN_REVIEWABLE_STATUSES } from "~/features/flight/model/flightPlanRevision.model";

const REVIEWABLE = new Set<FlightStatus>(FLIGHT_PLAN_REVIEWABLE_STATUSES);

type Props = Pick<TrackingPageProps, "flight" | "notices"> & {
  trackingView: TrackingViewState;
};

export function PreflightView({ flight, notices, trackingView }: Props) {
  const { events, reload } = useTrackedFlight();
  const { user } = useAuth();
  const { groups, entry, documentHref } = useFlightDocuments(trackingView);
  const followsPlan =
    flight.source === FlightSource.SimBrief &&
    user !== null &&
    flight.pilot?.id === user.id &&
    REVIEWABLE.has(flight.status);
  const hasPassengers = flight.serviceType === FlightServiceType.Passenger;

  return (
    <div className="flex flex-col gap-3">
      {notices}
      <FlightPhaseCard />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <BriefingDocumentButtons
          documents={[...groups.plan, entry(BriefingDocument.Pil, "PIL", hasPassengers ? undefined : NO_PASSENGERS)]}
        />
        {followsPlan && (
          <FlightPlanRevisionReview
            flightId={flight.id}
            flightNumber={flight.flightNumberWithoutSpaces}
            events={events}
            onBehalfOfCaptain={false}
            look="button"
            onDecided={reload}
          />
        )}
      </div>
      <PreflightBriefing documentHref={documentHref} />
    </div>
  );
}
