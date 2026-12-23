import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { twMerge } from "tailwind-merge";
import { useAuth } from "~/app-state/useAuth";
import { ShellSlot, ShellSlotPortal } from "~/app-state/useShellSlots";
import { DebriefView } from "~/features/debrief/components/DebriefView";
import { canOpenDebrief, mayReadDebrief } from "~/features/debrief/model/policy/debrief.policy";
import { CancellationBanner } from "~/features/flight/components/Dashboard/History/Header/CancellationBanner";
import { FlightHistoryHeader } from "~/features/flight/components/Dashboard/History/Header/FlightHistoryHeader";
import { FlightHistoryTopBar } from "~/features/flight/components/Dashboard/History/Header/FlightHistoryTopBar";
import { HistoryMapBox } from "~/features/flight/components/Dashboard/History/Map/HistoryMapBox";
import { FlightRecordCard } from "~/features/flight/components/Dashboard/History/Record/FlightRecordCard";
import { HistoryDocumentTabs } from "~/features/flight/components/Dashboard/History/Tabs/HistoryDocumentTabs";
import { HistoryCargoTab } from "~/features/flight/components/Dashboard/History/Tabs/Tab/HistoryCargoTab";
import { HistoryDelaysTab } from "~/features/flight/components/Dashboard/History/Tabs/Tab/HistoryDelaysTab";
import { HistoryEventsTab } from "~/features/flight/components/Dashboard/History/Tabs/Tab/HistoryEventsTab";
import { HistoryFuelAndLoadTab } from "~/features/flight/components/Dashboard/History/Tabs/Tab/HistoryFuelAndLoadTab";
import { HistoryOfpTab } from "~/features/flight/components/Dashboard/History/Tabs/Tab/HistoryOfpTab";
import { HistoryPassengersTab } from "~/features/flight/components/Dashboard/History/Tabs/Tab/HistoryPassengersTab";
import { HistoryRouteTab } from "~/features/flight/components/Dashboard/History/Tabs/Tab/HistoryRouteTab";
import { HistoryRunwayAnalysisTab } from "~/features/flight/components/Dashboard/History/Tabs/Tab/HistoryRunwayAnalysisTab";
import { DiversionBanner } from "~/features/flight/components/Dashboard/Tracking/Header/DiversionBanner";
import { useFlightHistoryEntry } from "~/features/flight/hooks/useFlightHistoryStage";
import { useHistoryFlight } from "~/features/flight/hooks/useHistoryFlight";
import { defaultHistoryTab } from "~/features/flight/model/calculation/historyView.calculation";
import { FlightSource } from "~/features/flight/model/flight.model";
import { HistoryTab, HistoryView } from "~/features/flight/model/historyView.model";
import { historyFlightPath, resolveHistoryLocation } from "~/features/flight/model/mapper/historyView.mapper";
import { RouteBriefingProvider } from "~/features/route/hooks/useRouteBriefing";
import { useCoveredHeight } from "~/shared/hooks/useCoveredHeight";
import { usePageTitle } from "~/shared/hooks/usePageTitle";
import { LoadFailedState } from "~/shared/ui/Display/LoadFailedState";

const MAP_OVERLAY =
  "md:pointer-events-none md:absolute md:inset-0 md:z-10 md:overflow-y-auto md:[scrollbar-gutter:stable]";
const MAP_OVERLAY_COLUMN = "md:mx-auto md:max-w-7xl md:p-6 md:*:pointer-events-auto";
const MAP_LAYER = "md:absolute md:inset-0";
const PARKED_MAP_LAYER = "invisible absolute inset-0";

type TabPanelProps = {
  tab: HistoryTab;
  flightId: string;
};

function TabPanel({ tab, flightId }: TabPanelProps) {
  switch (tab) {
    case HistoryTab.Route:
      return <HistoryRouteTab />;
    case HistoryTab.FuelAndCrew:
      return <HistoryFuelAndLoadTab />;
    case HistoryTab.Passengers:
      return <HistoryPassengersTab />;
    case HistoryTab.Cargo:
      return <HistoryCargoTab />;
    case HistoryTab.OperationalFlightPlan:
      return <HistoryOfpTab />;
    case HistoryTab.RunwayAnalysis:
      return <HistoryRunwayAnalysisTab />;
    case HistoryTab.Events:
      return <HistoryEventsTab />;
    case HistoryTab.Delays:
      return <HistoryDelaysTab flightId={flightId} />;
  }
}

type Props = {
  flightId: string;
  viewSlug: string | undefined;
  tabSlug: string | undefined;
};

export function FlightHistoryDashboard({ flightId, viewSlug, tabSlug }: Props) {
  const { flight, diversion, cancellation, loadsheets, loadFailed } = useHistoryFlight();
  const { user } = useAuth();
  const entry = useFlightHistoryEntry();
  const [isEntering] = useState(entry?.handoff?.flightId === flightId);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isSimbriefAvailable = flight?.source === FlightSource.SimBrief;
  const { view, tab } = resolveHistoryLocation(viewSlug, tabSlug, isSimbriefAvailable);
  const isHistoryView = view === HistoryView.History;
  const isDebriefView = view === HistoryView.Debrief;
  const isDocumentsView = view === HistoryView.Documents;
  const mapCover = useCoveredHeight<HTMLDivElement, HTMLDivElement>(isHistoryView && flight !== null);
  const [isMapMounted, setIsMapMounted] = useState(false);
  const [documentsTab, setDocumentsTab] = useState<HistoryTab | null>(null);
  const canonicalPath = historyFlightPath(flightId, view, isDocumentsView ? tab : undefined);

  usePageTitle(flight ? `Flight history · ${flight.flightNumber}` : "Flight history");

  if (isHistoryView && !isMapMounted) {
    setIsMapMounted(true);
  }

  if (isDocumentsView && tab !== documentsTab) {
    setDocumentsTab(tab);
  }

  useEffect(() => {
    if (flight !== null && canonicalPath !== pathname) {
      navigate(canonicalPath, { replace: true });
    }
  }, [flight, canonicalPath, pathname, navigate]);

  if (loadFailed) {
    return <LoadFailedState title="This flight could not be loaded. Reload the page to try again." />;
  }

  if (!flight) {
    return <div className="py-16 text-center text-gray-500 dark:text-gray-400">Loading…</div>;
  }

  const offersDebrief =
    view === HistoryView.Debrief || (mayReadDebrief(flight.pilot?.id ?? null, user) && canOpenDebrief(flight));
  const views = [
    { key: HistoryView.History, label: "History", to: historyFlightPath(flight.id) },
    ...(offersDebrief
      ? [{ key: HistoryView.Debrief, label: "Debrief", to: historyFlightPath(flight.id, HistoryView.Debrief) }]
      : []),
    {
      key: HistoryView.Documents,
      label: "Documents",
      to: historyFlightPath(flight.id, HistoryView.Documents, documentsTab ?? defaultHistoryTab(isSimbriefAvailable)),
    },
  ];

  return (
    <RouteBriefingProvider flight={flight} loadsheets={loadsheets}>
      <ShellSlotPortal slot={ShellSlot.TopBar}>
        <FlightHistoryTopBar flight={flight} diverted={diversion !== null} views={views} activeView={view} />
      </ShellSlotPortal>
      <div data-full-bleed={isHistoryView || undefined} className={isHistoryView ? MAP_OVERLAY : undefined}>
        <div className={isHistoryView ? MAP_OVERLAY_COLUMN : undefined}>
          <div
            ref={mapCover.coverRef}
            data-history-cards=""
            data-entering={isEntering || undefined}
            className={twMerge(
              "mb-4 flex flex-col gap-3",
              isDebriefView && diversion === null && cancellation === null && "md:hidden",
            )}
          >
            <FlightHistoryHeader
              flight={flight}
              diversion={diversion}
              cancellation={cancellation}
              views={views}
              activeView={view}
              className="md:hidden"
            />
            {diversion && (
              <div className="max-md:hidden">
                <DiversionBanner diversion={diversion} label="Diverted to" />
              </div>
            )}
            {cancellation && (
              <div className="max-md:hidden">
                <CancellationBanner cancellation={cancellation} />
              </div>
            )}
            {!isDebriefView && (
              <FlightRecordCard
                flight={flight}
                loadsheets={loadsheets}
                className={isHistoryView ? "hidden md:flex" : undefined}
              />
            )}
          </div>
        </div>
      </div>

      {isMapMounted && (
        <HistoryMapBox
          key={flight.id}
          ref={mapCover.targetRef}
          className={isHistoryView ? MAP_LAYER : PARKED_MAP_LAYER}
          topInset={mapCover.coveredHeight}
        />
      )}

      {isHistoryView && <FlightRecordCard flight={flight} loadsheets={loadsheets} className="mt-3 md:hidden" />}

      {isDebriefView && <DebriefView flight={flight} diversionAirport={diversion?.airport ?? null} />}

      {isDocumentsView && (
        <>
          <HistoryDocumentTabs
            tab={tab}
            setTab={(next) => navigate(historyFlightPath(flight.id, HistoryView.Documents, next))}
            isSimbriefAvailable={isSimbriefAvailable}
          />
          <div className="mt-4 flex flex-col gap-4">
            <TabPanel tab={tab} flightId={flight.id} />
          </div>
        </>
      )}
    </RouteBriefingProvider>
  );
}
