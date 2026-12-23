import React from "react";
import { LuBan, LuClipboardList, LuMap, LuPlaneLanding, LuRepeat } from "react-icons/lu";
import { useAuth } from "~/app-state/useAuth";
import { canOpenDebrief, mayReadDebrief } from "~/features/debrief/model/policy/debrief.policy";
import { CANCEL_WINDOW, type CancelFlightAction } from "~/features/flight/components/Briefing/AbnormalActions";
import {
  type BriefingDocumentEntry,
  OPENED_FROM_BRIEFING,
} from "~/features/flight/components/Briefing/BriefingDocumentLink";
import type { FlightDocumentGroups } from "~/features/flight/hooks/useFlightDocuments";
import { useNextFlight } from "~/features/flight/hooks/useNextFlight";
import { useTrackedFlight } from "~/features/flight/hooks/useTrackedFlight";
import type { TrackingViewState } from "~/features/flight/hooks/useTrackingView";
import type { BriefingDocument } from "~/features/flight/model/briefingPhase.model";
import { TrackingView } from "~/features/flight/model/trackingView.model";
import { SideMenuGroup } from "~/shared/ui/SideMenu/SideMenuGroup";
import { SideMenuRow } from "~/shared/ui/SideMenu/SideMenuRow";

type Props = {
  trackingView: TrackingViewState;
  groups: FlightDocumentGroups;
  cancel: CancelFlightAction | null;
};

type DocumentsProps = {
  label: string;
  entries: BriefingDocumentEntry[];
  opened: BriefingDocument | null;
};

function Documents({ label, entries, opened }: DocumentsProps) {
  return (
    <SideMenuGroup label={label}>
      {entries.map((entry) => (
        <SideMenuRow
          key={entry.document}
          label={entry.label}
          to={entry.href ?? undefined}
          unavailableReason={entry.unavailableReason}
          isCurrent={opened === entry.document}
          state={OPENED_FROM_BRIEFING}
        />
      ))}
    </SideMenuGroup>
  );
}

export function FlightMenu({ trackingView, groups, cancel }: Props) {
  const { flight } = useTrackedFlight();
  const { user } = useAuth();
  const { rotation } = useNextFlight();
  const opened = trackingView.document;
  const onView = (view: TrackingView) => opened === null && trackingView.view === view;

  return (
    <>
      <SideMenuGroup>
        <SideMenuRow
          label="Briefing"
          icon={LuClipboardList}
          to={trackingView.pathTo(TrackingView.Briefing)}
          isCurrent={onView(TrackingView.Briefing)}
        />
        <SideMenuRow
          label="Tracking"
          icon={LuMap}
          to={trackingView.pathTo(TrackingView.Tracking)}
          isCurrent={onView(TrackingView.Tracking)}
        />
        {flight !== null && mayReadDebrief(flight.pilot?.id ?? null, user) && (
          <SideMenuRow
            label="Debrief"
            icon={LuPlaneLanding}
            to={trackingView.pathTo(TrackingView.Debrief)}
            unavailableReason={canOpenDebrief(flight) ? undefined : "Opens after takeoff"}
            isCurrent={onView(TrackingView.Debrief)}
          />
        )}
      </SideMenuGroup>
      {flight !== null && rotation?.containsFlight(flight.id) && (
        <SideMenuGroup label="Rotation">
          <SideMenuRow label={rotation.name} icon={LuRepeat} to={`/rotations/${rotation.id}`} isCurrent={false} />
        </SideMenuGroup>
      )}
      <Documents label="Plan" entries={groups.plan} opened={opened} />
      <Documents label="On board" entries={groups.onBoard} opened={opened} />
      <Documents label="Records" entries={groups.records} opened={opened} />
      {cancel !== null && (
        <SideMenuGroup>
          <SideMenuRow
            label="Cancel flight"
            icon={LuBan}
            onClick={cancel.onCancel}
            unavailableReason={cancel.isPossible ? undefined : CANCEL_WINDOW}
            isCurrent={false}
          />
        </SideMenuGroup>
      )}
    </>
  );
}
