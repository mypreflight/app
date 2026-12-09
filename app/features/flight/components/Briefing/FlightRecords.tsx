import React, { useState } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "~/app-state/useAuth";
import { ShellSlot, ShellSlotPortal } from "~/app-state/useShellSlots";
import { ReportDiversionModal } from "~/features/diversion/components/ReportDiversionModal";
import { DeclareEmergencyModal } from "~/features/emergency/components/DeclareEmergencyModal";
import { BriefingRecordsStrip } from "~/features/flight/components/Briefing/BriefingRecordsStrip";
import { FlightBriefingDocument } from "~/features/flight/components/Briefing/FlightBriefingDocument";
import { CancelFlightModal } from "~/features/flight/components/Modal/CancelFlightModal";
import { useFlightDocuments } from "~/features/flight/hooks/useFlightDocuments";
import { useTrackedFlight } from "~/features/flight/hooks/useTrackedFlight";
import type { TrackingViewState } from "~/features/flight/hooks/useTrackingView";
import { BriefingDocument, NO_PASSENGERS } from "~/features/flight/model/briefingPhase.model";
import { FlightServiceType } from "~/features/flight/model/flight.model";
import { occupantsLabel } from "~/features/flight/model/mapper/occupants.mapper";
import { canCancelFlight, mayCancelFlight } from "~/features/flight/model/policy/cancellation.policy";
import { canReportDiversion } from "~/features/flight/model/policy/diversion.policy";
import { canDeclareEmergency } from "~/features/flight/model/policy/emergency.policy";
import { SHELL_BARS_QUERY, useMediaQuery } from "~/shared/hooks/useMediaQuery";

type Props = {
  trackingView: TrackingViewState;
};

const RECORDS_CARD =
  "mt-3 rounded-2xl border border-gray-200 bg-white px-3 py-2.5 dark:border-gray-800 dark:bg-gray-900";

export function FlightRecords({ trackingView }: Props) {
  const { flight, activeEmergency, diversion, emergencies } = useTrackedFlight();
  const { entry, closeDocument, pilRequest, changePilRequest } = useFlightDocuments(trackingView);
  const hasShellBars = useMediaQuery(SHELL_BARS_QUERY);
  const [declaring, setDeclaring] = useState(false);
  const [reportingDiversion, setReportingDiversion] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();

  if (flight === null) {
    return null;
  }

  const passengers = flight.serviceType === FlightServiceType.Passenger;
  const hasAbnormalRecord = emergencies.length > 0 || diversion !== null;
  const diversionPossible = canReportDiversion(flight.status, diversion);
  const switchToDiversion = () => {
    setCancelling(false);
    setReportingDiversion(true);
  };

  const records = (
    <BriefingRecordsStrip
      onBoard={[
        entry(BriefingDocument.Crew, "Crew"),
        entry(BriefingDocument.Pil, occupantsLabel(flight.serviceType), passengers ? undefined : NO_PASSENGERS),
        entry(BriefingDocument.Cargo, "Cargo"),
        entry(BriefingDocument.Fuel, "Fuel"),
      ]}
      records={[
        entry(BriefingDocument.Timesheet, "Timesheet"),
        entry(BriefingDocument.Activity, "Activity log"),
        entry(BriefingDocument.Delay, "Delay report"),
        ...(hasAbnormalRecord ? [entry(BriefingDocument.Emergencies, "Emergencies and diversions")] : []),
      ]}
      canDeclareEmergency={canDeclareEmergency(flight.status, activeEmergency)}
      canReportDiversion={diversionPossible}
      mayCancelFlight={mayCancelFlight(flight.pilot?.id ?? null, user)}
      canCancelFlight={canCancelFlight(flight.status)}
      onDeclareEmergency={() => setDeclaring(true)}
      onReportDiversion={() => setReportingDiversion(true)}
      onCancelFlight={() => setCancelling(true)}
      className={hasShellBars ? undefined : RECORDS_CARD}
    />
  );

  return (
    <>
      {hasShellBars ? <ShellSlotPortal slot={ShellSlot.BottomBar}>{records}</ShellSlotPortal> : records}

      {trackingView.document !== null && (
        <FlightBriefingDocument
          document={trackingView.document}
          pilRequest={pilRequest}
          onPilRequestChange={changePilRequest}
          onClose={closeDocument}
        />
      )}

      {declaring && <DeclareEmergencyModal close={() => setDeclaring(false)} />}
      {reportingDiversion && <ReportDiversionModal close={() => setReportingDiversion(false)} />}
      {cancelling && (
        <CancelFlightModal
          close={() => setCancelling(false)}
          onCancelled={() => navigate("/")}
          onReportDiversion={diversionPossible ? switchToDiversion : undefined}
        />
      )}
    </>
  );
}
