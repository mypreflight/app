import { type ReactElement, useEffect, useMemo, useState } from "react";
import { useAuth } from "~/app-state/useAuth";
import { ShellSlot, ShellSlotPortal } from "~/app-state/useShellSlots";
import { useAdsbData } from "~/features/adsb/hooks/useAdsbData";
import { DebriefView } from "~/features/debrief/components/DebriefView";
import { canOpenDebrief, mayReadDebrief } from "~/features/debrief/model/policy/debrief.policy";
import { FlightRecords } from "~/features/flight/components/Briefing/FlightRecords";
import { DelayNotice } from "~/features/flight/components/Dashboard/Tracking/DelayNotice";
import { DiversionBanner } from "~/features/flight/components/Dashboard/Tracking/Header/DiversionBanner";
import { FlightQuickStatus } from "~/features/flight/components/Dashboard/Tracking/Header/FlightQuickStatus";
import { FlightTopBar } from "~/features/flight/components/Dashboard/Tracking/Header/FlightTopBar";
import { FlightTrackingHeader } from "~/features/flight/components/Dashboard/Tracking/Header/FlightTrackingHeader";
import { ReadyBar } from "~/features/flight/components/Dashboard/Tracking/ReadyBar";
import { ApproachView } from "~/features/flight/components/Dashboard/Tracking/View/ApproachView";
import { EnRouteView } from "~/features/flight/components/Dashboard/Tracking/View/EnRouteView";
import { PreflightView } from "~/features/flight/components/Dashboard/Tracking/View/PreflightView";
import { TaxiInView } from "~/features/flight/components/Dashboard/Tracking/View/TaxiInView";
import { TaxiOutView } from "~/features/flight/components/Dashboard/Tracking/View/TaxiOutView";
import { ViewLayer } from "~/features/flight/components/Dashboard/Tracking/View/ViewLayer";
import { createLift, type Lift } from "~/features/flight/components/Dashboard/Tracking/View/viewLeaving";
import { useOceanicEntry } from "~/features/flight/hooks/useOceanicEntry";
import { usePilotAttention } from "~/features/flight/hooks/usePilotAttention";
import { useTrackedFlight } from "~/features/flight/hooks/useTrackedFlight";
import { useTrackedFlightAdsb } from "~/features/flight/hooks/useTrackedFlightAdsb";
import { useTrackingView } from "~/features/flight/hooks/useTrackingView";
import { BriefingDocument } from "~/features/flight/model/briefingDocument.model";
import { routeMilestones, withEntryAt } from "~/features/flight/model/calculation/routeMilestones.calculation";
import type { Flight } from "~/features/flight/model/flight.model";
import { canReportFixFuel } from "~/features/flight/model/policy/flight.policy";
import { NO_ROUTE_MILESTONES, TrackingView } from "~/features/flight/model/trackingView.model";
import { RouteBriefingProvider, useRouteBriefingState } from "~/features/route/hooks/useRouteBriefing";
import { useNow } from "~/shared/hooks/useNow";
import { usePageTitle } from "~/shared/hooks/usePageTitle";
import { prefersReducedMotion } from "~/shared/lib/reducedMotion";

const CLOCK_TICK_MS = 10_000;

/** Cruise and Oceanic are one page with one map, so it stays when the pilot goes from one to the other. */
const EN_ROUTE = "en-route";

function pageOf(view: TrackingView): string {
  return view === TrackingView.Cruise || view === TrackingView.Oceanic ? EN_ROUTE : view;
}

type ShownView = {
  view: TrackingView;
  leavingBy: Lift | null;
};

type FlightViewsProps = {
  flight: Flight;
  viewSlug: string | undefined;
  tabSlug: string | undefined;
};

function FlightViews({ flight, viewSlug, tabSlug }: FlightViewsProps) {
  const { diversion, loading } = useTrackedFlight();
  const { user } = useAuth();
  const { flightPath } = useAdsbData();
  const { briefing, isSettled, takeoffTime } = useRouteBriefingState();
  const now = useNow(CLOCK_TICK_MS);
  const [entry, setEntry] = useOceanicEntry(flight.id);
  const [lift, setLift] = useState<Lift | null>(null);
  // Opened from the dashboard's globe, the map is there before the rest of the flight has been read.
  const [isEntering, setIsEntering] = useState(loading);
  usePilotAttention();

  if (isEntering && !loading) {
    setIsEntering(false);
  }

  const milestones = useMemo(() => {
    if (!isSettled) return null;

    const planned = routeMilestones(briefing?.route.fixes ?? [], briefing?.oceanicCrossing, takeoffTime);

    return entry === null ? planned : withEntryAt(planned, entry.at);
  }, [isSettled, briefing, takeoffTime, entry]);

  const pullBackAtTakeoff = (from: TrackingView, to: TrackingView): boolean => {
    const position = flightPath.at(-1);
    if (from !== TrackingView.TaxiOut || to !== TrackingView.Cruise || position === undefined) return false;
    if (prefersReducedMotion()) return false;

    setLift(createLift(position));
    return true;
  };

  const trackingView = useTrackingView({
    flight,
    viewSlug,
    tabSlug,
    milestones,
    readsDebrief: mayReadDebrief(flight.pilot?.id ?? null, user) && canOpenDebrief(flight),
    now,
    onAdvance: pullBackAtTakeoff,
  });

  if (trackingView === null) {
    return <div>Loading…</div>;
  }

  const known = milestones ?? NO_ROUTE_MILESTONES;
  const hasLanded = (flight.timesheet.actual?.arrivalTime ?? null) !== null;
  // A flight that has diverted or landed won't make the crossing its plan still has ahead.
  const isEntryInSight =
    entry !== null && diversion === null && !hasLanded && (known.oceanicExit === null || now <= known.oceanicExit);

  const { view: shown, document } = trackingView;
  const isLifting = lift !== null && shown !== TrackingView.TaxiOut;
  const layers: ShownView[] = [
    ...(isLifting ? [{ view: TrackingView.TaxiOut, leavingBy: lift }] : []),
    { view: shown, leavingBy: null },
  ];
  const notices = (
    <>
      <DelayNotice isDelayReportShown={document === BriefingDocument.Delay} />
      {diversion !== null && (
        <div className="max-md:hidden">
          <DiversionBanner diversion={diversion} />
        </div>
      )}
    </>
  );

  const pageFor = (view: TrackingView): ReactElement | null => {
    const page = { flight, now, notices, isCurrent: trackingView.current === view };

    if (isEntering && pageOf(view) !== EN_ROUTE) {
      return null;
    }

    switch (view) {
      case TrackingView.Preflight:
        return <PreflightView flight={flight} notices={notices} trackingView={trackingView} />;
      case TrackingView.TaxiOut:
        return <TaxiOutView {...page} />;
      case TrackingView.Cruise:
      case TrackingView.Oceanic:
        return (
          <EnRouteView
            {...page}
            isOceanic={view === TrackingView.Oceanic}
            milestones={known}
            entry={entry}
            onSetEntry={setEntry}
            lift={lift}
            isEntering={isEntering}
          />
        );
      case TrackingView.Approach:
        return <ApproachView {...page} topOfDescent={known.topOfDescent} />;
      case TrackingView.TaxiIn:
        return <TaxiInView {...page} />;
      case TrackingView.Debrief:
        return (
          <div className="flex flex-col gap-3">
            {notices}
            <DebriefView flight={flight} diversionAirport={diversion?.airport ?? null} />
          </div>
        );
    }
  };

  return (
    <>
      <ShellSlotPortal slot={ShellSlot.TopBar}>
        <FlightTopBar
          flight={flight}
          diverted={diversion !== null}
          showsCities={trackingView.view !== TrackingView.Debrief}
          entry={isEntryInSight ? entry : null}
          now={now}
        />
      </ShellSlotPortal>
      {!isEntering && (
        <ShellSlotPortal slot={ShellSlot.MenuReadings}>
          <FlightQuickStatus />
        </ShellSlotPortal>
      )}
      {trackingView.ready !== null && (
        <ReadyBar view={trackingView.ready} onOpen={trackingView.openReady} onStay={trackingView.stay} />
      )}
      {!isEntering && (
        <FlightTrackingHeader
          trackingView={trackingView}
          entry={isEntryInSight ? entry : null}
          now={now}
          className="mb-3 md:hidden"
        />
      )}
      <div className="relative h-full">
        {layers.map(({ view, leavingBy }) => (
          <ViewLayer key={pageOf(view)} leavingBy={leavingBy} onGone={() => setLift(null)}>
            {pageFor(view)}
          </ViewLayer>
        ))}
      </div>
      {!isEntering && <FlightRecords trackingView={trackingView} />}
    </>
  );
}

type Props = {
  flightId: string;
  viewSlug: string | undefined;
  tabSlug: string | undefined;
};

export function FlightTrackingDashboard({ flightId, viewSlug, tabSlug }: Props) {
  const { flight, loadsheets, setFlightId } = useTrackedFlight();
  useTrackedFlightAdsb();
  usePageTitle(flight ? `Tracking flight ${flight.flightNumber}` : "Tracking");

  useEffect(() => {
    setFlightId(flightId);
  }, [flightId, setFlightId]);

  if (!flight) {
    return <div>Loading…</div>;
  }

  return (
    <RouteBriefingProvider flight={flight} loadsheets={loadsheets} canReportFuel={canReportFixFuel(flight.status)}>
      <FlightViews key={flight.id} flight={flight} viewSlug={viewSlug} tabSlug={tabSlug} />
    </RouteBriefingProvider>
  );
}
