import React, { type ReactNode } from "react";
import { FaRoute } from "react-icons/fa6";
import { FlightCargoPanel } from "~/features/cargo-manifest/components/FlightCargoPanel";
import { BriefingDocumentDrawer, type DrawerWidth } from "~/features/flight/components/Briefing/BriefingDocumentDrawer";
import { PassengerInformationList } from "~/features/flight/components/Briefing/PassengerInformationList";
import { TINTED_PANEL } from "~/features/flight/components/Briefing/tintedCard";
import { ManifestUnavailableState } from "~/features/flight/components/Cabin/ManifestUnavailableState";
import { CrewList } from "~/features/flight/components/Crew/CrewList";
import { FlightDelaysTab } from "~/features/flight/components/Dashboard/Tabs/Tab/FlightDelaysTab";
import { FlightEmergenciesDiversionsTab } from "~/features/flight/components/Dashboard/Tabs/Tab/FlightEmergenciesDiversionsTab";
import { FlightOfpTab } from "~/features/flight/components/Dashboard/Tabs/Tab/FlightOfpTab";
import { FlightRunwayAnalysisTab } from "~/features/flight/components/Dashboard/Tabs/Tab/FlightRunwayAnalysisTab";
import { FuelPlanPanel } from "~/features/flight/components/Fuel/FuelPlanPanel";
import { FlightEventsTimeline } from "~/features/flight/components/Overview/FlightEventsTimeline";
import { FlightTimesheets } from "~/features/flight/components/Overview/FlightTimesheets";
import { useFlightCabin } from "~/features/flight/hooks/useFlightCabin";
import { useFlightCrew } from "~/features/flight/hooks/useFlightCrew";
import { useTrackedFlight } from "~/features/flight/hooks/useTrackedFlight";
import { BriefingDocument } from "~/features/flight/model/briefingPhase.model";
import { loadsheetPassengers } from "~/features/flight/model/calculation/loadsheets.calculation";
import { layoutMismatch, manifestVersion } from "~/features/flight/model/calculation/manifest.calculation";
import type { Flight, SpecialServiceRequest } from "~/features/flight/model/flight.model";
import { NotocConfirmationStep } from "~/features/notoc/components/NotocConfirmationStep";
import { NavLog } from "~/features/route/components/NavLog/NavLog";
import { RouteEndCard } from "~/features/route/components/NavLog/RouteEndCard";
import { useRouteBriefingState } from "~/features/route/hooks/useRouteBriefing";
import { RouteProcedure } from "~/features/route/model/filedRoute.model";
import { filedProcedure, parseFiledRoute } from "~/features/route/model/mapper/filedRoute.mapper";
import { PanelEmptyState } from "~/shared/ui/Display/PanelEmptyState";
import { LoadingData } from "~/shared/ui/Table/LoadingStates/LoadingData";

type Props = {
  document: BriefingDocument;
  pilRequest: SpecialServiceRequest | null;
  onPilRequestChange: (request: SpecialServiceRequest | null) => void;
  onClose: () => void;
};

type DocumentView = {
  title: string;
  width?: DrawerWidth;
  className?: string;
  body: ReactNode;
};

export function FlightBriefingDocument({ document, pilRequest, onPilRequestChange, onClose }: Props) {
  const { flight } = useTrackedFlight();

  if (flight === null) {
    return null;
  }

  const view = documentView(flight, document, pilRequest, onPilRequestChange);

  return (
    <BriefingDocumentDrawer
      title={view.title}
      width={view.width}
      className={view.className}
      returnFocusTo={`[data-briefing-document="${document}"]`}
      onClose={onClose}
    >
      {view.body}
    </BriefingDocumentDrawer>
  );
}

function documentView(
  flight: Flight,
  document: BriefingDocument,
  pilRequest: SpecialServiceRequest | null,
  onPilRequestChange: (request: SpecialServiceRequest | null) => void,
): DocumentView {
  switch (document) {
    case BriefingDocument.NavLog:
      return { title: "Nav log", width: "content", body: <NavLogDocument /> };
    case BriefingDocument.Ofp:
      return { title: "OFP", body: <FlightOfpTab /> };
    case BriefingDocument.Fuel:
      return { title: "Fuel plan", width: "content", className: TINTED_PANEL, body: <FuelDocument flight={flight} /> };
    case BriefingDocument.RunwayAnalysis:
      return { title: "Runway analysis", body: <FlightRunwayAnalysisTab /> };
    case BriefingDocument.Notoc:
      return { title: "NOTOC", body: <NotocConfirmationStep flight={flight} /> };
    case BriefingDocument.Pil:
      return {
        title: "Passenger information list",
        width: "split",
        className: TINTED_PANEL,
        body: <PilDocument flight={flight} request={pilRequest} onRequestChange={onPilRequestChange} />,
      };
    case BriefingDocument.Cargo:
      return { title: "Cargo", width: "wide", body: <FlightCargoPanel flight={flight} /> };
    case BriefingDocument.Crew:
      return { title: "Crew", width: "content", className: TINTED_PANEL, body: <CrewDocument flight={flight} /> };
    case BriefingDocument.Timesheet:
      return { title: "Timesheet", body: <FlightTimesheets /> };
    case BriefingDocument.Activity:
      return { title: "Activity log", body: <ActivityDocument flight={flight} /> };
    case BriefingDocument.Delay:
      return { title: "Delay report", body: <FlightDelaysTab /> };
    case BriefingDocument.Emergencies:
      return { title: "Emergencies and diversions", width: "wide", body: <FlightEmergenciesDiversionsTab /> };
  }
}

type FuelDocumentProps = {
  flight: Flight;
};

function FuelDocument({ flight }: FuelDocumentProps) {
  const { loadsheets } = useTrackedFlight();

  return <FuelPlanPanel flight={flight} loadsheets={loadsheets} />;
}

function NavLogDocument() {
  const {
    briefing,
    insights,
    endpoints,
    loading,
    selectedOrdinal,
    select,
    canReportFuel,
    takeoffTime,
    expectedTakeoffTime,
    loadedTakeoffFuelKg,
    reportFixFuel,
  } = useRouteBriefingState();

  if (loading) {
    return <LoadingData />;
  }

  if (insights.length === 0) {
    return (
      <PanelEmptyState
        icon={FaRoute}
        title="No nav log"
        body="This flight carries no filed plan, so there are no fixes to list."
      />
    );
  }

  const tokens =
    briefing === null || endpoints === null
      ? []
      : parseFiledRoute(briefing.route, endpoints.departure, endpoints.destination);

  return (
    <div className="flex flex-col gap-3">
      {endpoints !== null && (
        <div className="flex flex-wrap gap-3">
          <RouteEndCard
            end="departure"
            icao={endpoints.departure.icao}
            runway={endpoints.departure.runway}
            procedure={filedProcedure(tokens, RouteProcedure.Sid)}
          />
          <RouteEndCard
            end="arrival"
            icao={endpoints.destination.icao}
            runway={endpoints.destination.runway}
            procedure={filedProcedure(tokens, RouteProcedure.Star)}
          />
        </div>
      )}
      <div className="overflow-clip rounded-xl border border-gray-200 dark:border-gray-700">
        <NavLog
          insights={insights}
          endpoints={endpoints}
          expectedTakeoffTime={expectedTakeoffTime}
          loadedTakeoffFuelKg={loadedTakeoffFuelKg}
          selectedOrdinal={selectedOrdinal}
          onSelect={select}
          canReportFuel={canReportFuel}
          takeoffTime={takeoffTime}
          onReportFuel={reportFixFuel}
          headerClassName="-top-4"
          sizing="content"
        />
      </div>
    </div>
  );
}

type PilDocumentProps = {
  flight: Flight;
  request: SpecialServiceRequest | null;
  onRequestChange: (request: SpecialServiceRequest | null) => void;
};

function PilDocument({ flight, request, onRequestChange }: PilDocumentProps) {
  const { loadsheets, events } = useTrackedFlight();
  const cabin = useFlightCabin(flight, undefined, manifestVersion(loadsheets, events));

  if (cabin.status === "loading") {
    return <LoadingData />;
  }

  if (cabin.status === "unavailable") {
    return <ManifestUnavailableState gap={cabin.gap} />;
  }

  return (
    <PassengerInformationList
      manifest={cabin.manifest}
      seatMap={cabin.seatMap}
      mismatch={layoutMismatch(flight)}
      request={request}
      onRequestChange={onRequestChange}
    />
  );
}

type CrewDocumentProps = {
  flight: Flight;
};

function CrewDocument({ flight }: CrewDocumentProps) {
  const { loadsheets } = useTrackedFlight();
  const crew = useFlightCrew(flight.id);

  return (
    <CrewList
      pilot={flight.pilot}
      serviceType={flight.serviceType}
      crew={crew}
      passengers={loadsheetPassengers(loadsheets)}
    />
  );
}

type ActivityDocumentProps = {
  flight: Flight;
};

function ActivityDocument({ flight }: ActivityDocumentProps) {
  const { events } = useTrackedFlight();

  return <FlightEventsTimeline events={events} serviceType={flight.serviceType} />;
}
