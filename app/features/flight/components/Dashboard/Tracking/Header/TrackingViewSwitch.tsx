import { useEffect, useRef } from "react";
import { twMerge } from "tailwind-merge";
import { useAuth } from "~/app-state/useAuth";
import { canOpenDebrief, mayReadDebrief } from "~/features/debrief/model/policy/debrief.policy";
import type { TrackingViewState } from "~/features/flight/hooks/useTrackingView";
import type { Flight } from "~/features/flight/model/flight.model";
import { trackingViewLabel } from "~/features/flight/model/mapper/trackingView.mapper";
import { TrackingView } from "~/features/flight/model/trackingView.model";
import { ViewSwitch } from "~/shared/ui/Tabs/ViewSwitch";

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
  const views = trackingView.offered.filter((view) => view !== TrackingView.Debrief || offersDebrief);
  const row = useRef<HTMLDivElement>(null);
  const { view: active } = trackingView;

  // biome-ignore lint/correctness/useExhaustiveDependencies: the open view's name comes into sight whenever the view changes
  useEffect(() => {
    const link = row.current?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!row.current || !link) return;
    const from = row.current.getBoundingClientRect();
    const to = link.getBoundingClientRect();
    row.current.scrollLeft += to.left + to.width / 2 - (from.left + from.width / 2);
  }, [active, views.length]);

  return (
    <div ref={row} className={twMerge("min-w-0 overflow-x-auto [scrollbar-width:none]", className)}>
      <ViewSwitch
        label="Tracking view"
        activeKey={active}
        options={views.map((view) => ({ key: view, label: trackingViewLabel(view), to: trackingView.pathTo(view) }))}
        className="w-max min-w-full"
      />
    </div>
  );
}
