import React from "react";
import { useAuth } from "~/app-state/useAuth";
import { canOpenDebrief, mayReadDebrief } from "~/features/debrief/model/policy/debrief.policy";
import type { TrackingViewState } from "~/features/flight/hooks/useTrackingView";
import type { Flight } from "~/features/flight/model/flight.model";
import { TrackingView } from "~/features/flight/model/trackingView.model";
import { ViewSwitch } from "~/shared/ui/Tabs/ViewSwitch";

const VIEWS: { view: TrackingView; label: string }[] = [
  { view: TrackingView.Briefing, label: "Briefing" },
  { view: TrackingView.Tracking, label: "Tracking" },
  { view: TrackingView.Debrief, label: "Debrief" },
];

type Props = {
  trackingView: TrackingViewState;
  flight: Flight;
  className?: string;
};

export function TrackingViewSwitch({ trackingView, flight, className }: Props) {
  const { user } = useAuth();
  const offersDebrief =
    trackingView.view === TrackingView.Debrief ||
    (mayReadDebrief(flight.pilot?.id ?? null, user) && canOpenDebrief(flight));
  const views = VIEWS.filter(({ view }) => view !== TrackingView.Debrief || offersDebrief);

  return (
    <ViewSwitch
      label="Tracking view"
      activeKey={trackingView.view}
      options={views.map(({ view, label }) => ({ key: view, label, to: trackingView.pathTo(view) }))}
      className={className}
    />
  );
}
