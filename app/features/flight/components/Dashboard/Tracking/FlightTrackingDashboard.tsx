import React, { useEffect, useState } from "react";
import { twMerge } from "tailwind-merge";
import { ShellSlot, ShellSlotPortal } from "~/app-state/useShellSlots";
import { DebriefView } from "~/features/debrief/components/DebriefView";
import { FlightBriefing } from "~/features/flight/components/Briefing/FlightBriefing";
import { FlightRecords } from "~/features/flight/components/Briefing/FlightRecords";
import { DelayNotice } from "~/features/flight/components/Dashboard/Tracking/DelayNotice";
import { DiversionBanner } from "~/features/flight/components/Dashboard/Tracking/Header/DiversionBanner";
import { FlightQuickStatus } from "~/features/flight/components/Dashboard/Tracking/Header/FlightQuickStatus";
import { FlightTopBar } from "~/features/flight/components/Dashboard/Tracking/Header/FlightTopBar";
import { FlightTrackingHeader } from "~/features/flight/components/Dashboard/Tracking/Header/FlightTrackingHeader";
import {
  IDLE_CHROME_TIMEOUT_MS,
  idleChromeClass,
  idleLift,
  isIdleChromeEngaged,
} from "~/features/flight/components/Dashboard/Tracking/idleChrome";
import { MapBox } from "~/features/flight/components/Dashboard/Tracking/Map/MapBox";
import { FlightPhaseCard } from "~/features/flight/components/Dashboard/Tracking/Progress/FlightPhaseCard";
import { useTrackedFlight } from "~/features/flight/hooks/useTrackedFlight";
import { useTrackedFlightAdsb } from "~/features/flight/hooks/useTrackedFlightAdsb";
import { useIsSwitchingTrackingView, useTrackingView } from "~/features/flight/hooks/useTrackingView";
import { BriefingDocument } from "~/features/flight/model/briefingPhase.model";
import { trackingMapIntent } from "~/features/flight/model/calculation/trackingView.calculation";
import { FlightStatus } from "~/features/flight/model/flight.model";
import { canReportFixFuel } from "~/features/flight/model/policy/flight.policy";
import { TrackingView } from "~/features/flight/model/trackingView.model";
import { RouteBriefingProvider } from "~/features/route/hooks/useRouteBriefing";
import { useCoveredHeight } from "~/shared/hooks/useCoveredHeight";
import { useIdle } from "~/shared/hooks/useIdle";
import { SHELL_BARS_QUERY, useMediaQuery } from "~/shared/hooks/useMediaQuery";
import { usePageTitle } from "~/shared/hooks/usePageTitle";

const MAP_OVERLAY =
  "md:pointer-events-none md:absolute md:inset-0 md:z-10 md:overflow-y-auto md:[scrollbar-gutter:stable]";
const MAP_OVERLAY_COLUMN = "md:mx-auto md:max-w-7xl md:p-6";
const MAP_LAYER = "md:absolute md:inset-0";
const PARKED_MAP_LAYER = "invisible absolute inset-0";

type Props = {
  flightId: string;
  viewSlug: string | undefined;
  tabSlug: string | undefined;
};

export function FlightTrackingDashboard({ flightId, viewSlug, tabSlug }: Props) {
  const { flight, diversion, loadsheets, loading, setFlightId } = useTrackedFlight();
  const isSettling = loading && flight !== null;
  const [cardsEnter] = useState(isSettling);
  const trackingView = useTrackingView(flightId, flight, viewSlug, tabSlug);
  const isTracking = trackingView?.view === TrackingView.Tracking;
  const mapCover = useCoveredHeight<HTMLDivElement, HTMLDivElement>(isTracking);
  const isSwitchingView = useIsSwitchingTrackingView(flightId);
  const [isMapMounted, setIsMapMounted] = useState(false);
  const hasShellBars = useMediaQuery(SHELL_BARS_QUERY);
  const isIdle = useIdle(
    IDLE_CHROME_TIMEOUT_MS,
    isTracking && hasShellBars && !trackingView?.document,
    isIdleChromeEngaged,
  );
  useTrackedFlightAdsb();

  usePageTitle(flight ? `Tracking flight ${flight.flightNumber}` : "Tracking");

  useEffect(() => {
    setFlightId(flightId);
  }, [flightId, setFlightId]);

  if (isTracking && !isMapMounted) {
    setIsMapMounted(true);
  }

  if (!flight || !trackingView) {
    return <div>Loading…</div>;
  }

  const areCardsHidden = isIdle && flight.status === FlightStatus.InCruise;

  return (
    <RouteBriefingProvider flight={flight} loadsheets={loadsheets} canReportFuel={canReportFixFuel(flight.status)}>
      <ShellSlotPortal slot={ShellSlot.TopBar}>
        <FlightTopBar
          flight={flight}
          diverted={diversion !== null}
          showsCities={trackingView?.view !== TrackingView.Debrief}
        />
      </ShellSlotPortal>
      {!isSettling && (
        <ShellSlotPortal slot={ShellSlot.MenuReadings}>
          <FlightQuickStatus />
        </ShellSlotPortal>
      )}
      <div
        data-full-bleed={isTracking || undefined}
        data-tracking-overlay=""
        className={isTracking ? MAP_OVERLAY : undefined}
      >
        <div className={isTracking ? MAP_OVERLAY_COLUMN : undefined}>
          <div
            ref={mapCover.coverRef}
            data-entering={cardsEnter || undefined}
            className="mb-4"
            style={idleLift(mapCover.coveredHeight)}
          >
            {!isSettling && (
              <>
                <div
                  data-idle-chrome=""
                  inert={areCardsHidden || undefined}
                  className={twMerge("md:pointer-events-auto", idleChromeClass("top", areCardsHidden))}
                >
                  <DelayNotice isDelayReportShown={trackingView.document === BriefingDocument.Delay} />
                </div>
                <div
                  className={twMerge("flex flex-col gap-3", isSwitchingView && "[view-transition-name:tracking-cards]")}
                >
                  <FlightTrackingHeader trackingView={trackingView} className="md:hidden" />
                  {diversion && (
                    <div className="relative z-10 rounded-xl bg-white max-md:hidden md:pointer-events-auto dark:bg-gray-900">
                      <DiversionBanner diversion={diversion} />
                    </div>
                  )}
                  <div
                    data-idle-chrome=""
                    inert={areCardsHidden || undefined}
                    className={twMerge("md:pointer-events-auto", idleChromeClass("top", areCardsHidden))}
                  >
                    <FlightPhaseCard />
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {isMapMounted && (
        <MapBox
          key={flight.id}
          ref={mapCover.targetRef}
          className={isTracking ? MAP_LAYER : PARKED_MAP_LAYER}
          mapIntent={trackingMapIntent(flight.status)}
          topInset={mapCover.coveredHeight}
          isIdle={isIdle}
        />
      )}

      {trackingView.view === TrackingView.Briefing && !isSettling && <FlightBriefing trackingView={trackingView} />}
      {trackingView.view === TrackingView.Debrief && !isSettling && (
        <DebriefView flight={flight} diversionAirport={diversion?.airport ?? null} />
      )}
      {!isSettling && <FlightRecords trackingView={trackingView} />}
    </RouteBriefingProvider>
  );
}
