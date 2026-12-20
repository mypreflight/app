import React, { useState } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "~/app-state/useAuth";
import { ShellSlot, ShellSlotPortal } from "~/app-state/useShellSlots";
import { ReportDiversionModal } from "~/features/diversion/components/ReportDiversionModal";
import { DeclareEmergencyModal } from "~/features/emergency/components/DeclareEmergencyModal";
import type { CancelFlightAction } from "~/features/flight/components/Briefing/AbnormalActions";
import { BriefingRecordsStrip } from "~/features/flight/components/Briefing/BriefingRecordsStrip";
import { FlightBottomBar } from "~/features/flight/components/Briefing/FlightBottomBar";
import { FlightBriefingDocument } from "~/features/flight/components/Briefing/FlightBriefingDocument";
import { FlightMenu } from "~/features/flight/components/Briefing/FlightMenu";
import { CancelFlightModal } from "~/features/flight/components/Modal/CancelFlightModal";
import { useFlightDocuments } from "~/features/flight/hooks/useFlightDocuments";
import { useTrackedFlight } from "~/features/flight/hooks/useTrackedFlight";
import type { TrackingViewState } from "~/features/flight/hooks/useTrackingView";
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
  const { flight, activeEmergency, diversion } = useTrackedFlight();
  const { groups, closeDocument, pilRequest, changePilRequest } = useFlightDocuments(trackingView);
  const hasShellBars = useMediaQuery(SHELL_BARS_QUERY);
  const [declaring, setDeclaring] = useState(false);
  const [reportingDiversion, setReportingDiversion] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();

  if (flight === null) {
    return null;
  }

  const emergencyPossible = canDeclareEmergency(flight.status, activeEmergency);
  const diversionPossible = canReportDiversion(flight.status, diversion);
  const cancel: CancelFlightAction | null = mayCancelFlight(flight.pilot?.id ?? null, user)
    ? { isPossible: canCancelFlight(flight.status), onCancel: () => setCancelling(true) }
    : null;
  const switchToDiversion = () => {
    setCancelling(false);
    setReportingDiversion(true);
  };

  return (
    <>
      {hasShellBars ? (
        <>
          <ShellSlotPortal slot={ShellSlot.MenuPanel}>
            <FlightMenu trackingView={trackingView} groups={groups} cancel={cancel} />
          </ShellSlotPortal>
          <ShellSlotPortal slot={ShellSlot.BottomBar}>
            <FlightBottomBar
              flight={flight}
              canDeclareEmergency={emergencyPossible}
              canReportDiversion={diversionPossible}
              onDeclareEmergency={() => setDeclaring(true)}
              onReportDiversion={() => setReportingDiversion(true)}
            />
          </ShellSlotPortal>
        </>
      ) : (
        <BriefingRecordsStrip
          onBoard={groups.onBoard}
          records={groups.records}
          canDeclareEmergency={emergencyPossible}
          canReportDiversion={diversionPossible}
          onDeclareEmergency={() => setDeclaring(true)}
          onReportDiversion={() => setReportingDiversion(true)}
          cancel={cancel}
          className={RECORDS_CARD}
        />
      )}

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
