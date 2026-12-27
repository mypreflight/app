import type { IconType } from "react-icons";
import { LuBan, LuChartSpline, LuClipboardList, LuPlane, LuPlaneLanding, LuRepeat, LuWaves } from "react-icons/lu";
import { useAuth } from "~/app-state/useAuth";
import { canOpenDebrief, mayReadDebrief } from "~/features/debrief/model/policy/debrief.policy";
import { CANCEL_WINDOW, type CancelFlightAction } from "~/features/flight/components/Briefing/AbnormalActions";
import {
  type BriefingDocumentEntry,
  OPENED_FROM_BRIEFING,
} from "~/features/flight/components/Briefing/BriefingDocumentLink";
import { TaxiInIcon, TaxiOutIcon } from "~/features/flight/components/Dashboard/Tracking/taxiIcons";
import type { FlightDocumentGroups } from "~/features/flight/hooks/useFlightDocuments";
import { useNextFlight } from "~/features/flight/hooks/useNextFlight";
import { useTrackedFlight } from "~/features/flight/hooks/useTrackedFlight";
import type { TrackingViewState } from "~/features/flight/hooks/useTrackingView";
import type { BriefingDocument } from "~/features/flight/model/briefingDocument.model";
import { trackingViewLabel } from "~/features/flight/model/mapper/trackingView.mapper";
import { TrackingView } from "~/features/flight/model/trackingView.model";
import { SideMenuGroup } from "~/shared/ui/SideMenu/SideMenuGroup";
import { SideMenuRow } from "~/shared/ui/SideMenu/SideMenuRow";

const VIEW_ICONS: Record<TrackingView, IconType> = {
  [TrackingView.Preflight]: LuClipboardList,
  [TrackingView.TaxiOut]: TaxiOutIcon,
  [TrackingView.Cruise]: LuPlane,
  [TrackingView.Oceanic]: LuWaves,
  [TrackingView.Approach]: LuPlaneLanding,
  [TrackingView.TaxiIn]: TaxiInIcon,
  [TrackingView.Debrief]: LuChartSpline,
};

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
  const readsDebrief = flight !== null && mayReadDebrief(flight.pilot?.id ?? null, user);
  const views = trackingView.offered.filter((view) => view !== TrackingView.Debrief || readsDebrief);

  return (
    <>
      <SideMenuGroup>
        {views.map((view) => (
          <SideMenuRow
            key={view}
            label={trackingViewLabel(view)}
            icon={VIEW_ICONS[view]}
            to={trackingView.pathTo(view)}
            isCurrent={opened === null && trackingView.view === view}
            mark={trackingView.current === view ? "Now" : undefined}
            unavailableReason={
              view === TrackingView.Debrief && flight !== null && !canOpenDebrief(flight)
                ? "Opens after takeoff"
                : undefined
            }
          />
        ))}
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
