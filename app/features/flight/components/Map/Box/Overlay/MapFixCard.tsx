import { type RefObject, useRef } from "react";
import { useMapSettings } from "~/app-state/useMapSettings";
import { FixInfoCard } from "~/features/route/components/Chart/FixInfoCard";
import { usePlannedRoute } from "~/features/route/hooks/useRouteBriefing";
import type { PlannedRouteFix } from "~/features/route/model/route.model";
import type { FixInsight } from "~/features/route/model/routeInsights.model";
import { useFloatingPanel } from "~/shared/hooks/useFloatingPanel";
import type { MapFocus, MapFocusInsets } from "~/shared/lib/mapFocus";

const FIX_ZOOM = 8;

type Props = {
  isOpen: boolean;
  /** The map the card lies on, to centre a fix in what the card leaves free of it. */
  mapRef: RefObject<HTMLElement | null>;
  bottomInset: number;
  onClose: () => void;
  onFocus: (focus: MapFocus) => void;
};

function freeMapArea(map: DOMRect, card: DOMRect, bottomInset: number): MapFocusInsets {
  const isBesideCard = card.width < map.width / 2;

  return {
    top: isBesideCard ? 0 : card.bottom - map.top,
    right: 0,
    bottom: bottomInset,
    left: isBesideCard ? card.right - map.left : 0,
  };
}

/** The selected fix's card, for the column at the map's top left. */
export function MapFixCard({ isOpen, mapRef, bottomInset, onClose, onFocus }: Props) {
  const plannedRoute = usePlannedRoute();
  const { mapSettings, stopFollowing } = useMapSettings();
  const panelRef = useRef<HTMLDivElement>(null);
  const insights = plannedRoute?.insights ?? [];
  const index = insights.findIndex(({ fix }) => fix.ordinal === plannedRoute?.selectedOrdinal);
  const insight: FixInsight | undefined = insights[index];
  const { isRendered, panelProps } = useFloatingPanel(isOpen && mapSettings.routeDisplay !== "hide", panelRef);

  if (plannedRoute === null || insight === undefined || !isRendered) {
    return null;
  }

  const centerOn = ({ latitude, longitude }: PlannedRouteFix, zoom: number | null) => {
    stopFollowing();

    const map = mapRef.current?.getBoundingClientRect();
    const card = panelRef.current?.getBoundingClientRect();

    if (map !== undefined && card !== undefined) {
      onFocus({ position: [latitude, longitude], zoom, insets: freeMapArea(map, card, bottomInset) });
    }
  };

  const stepTo = (target: FixInsight | undefined) => {
    if (target === undefined) {
      return undefined;
    }

    return () => {
      plannedRoute.select(target.fix.ordinal);
      centerOn(target.fix, null);
    };
  };

  return (
    <div
      {...panelProps}
      ref={panelRef}
      className="floating-panel pointer-events-auto flex min-h-0 w-full max-w-88 flex-col max-md:max-h-[45dvh]"
    >
      <FixInfoCard
        insight={insight}
        onClose={onClose}
        onPrevious={stepTo(insights[index - 1])}
        onNext={stepTo(insights[index + 1])}
        onCenter={() => centerOn(insight.fix, FIX_ZOOM)}
        canReportFuel={plannedRoute.canReportFuel}
        takeoffTime={plannedRoute.takeoffTime}
        onReportFuel={plannedRoute.reportFixFuel}
      />
    </div>
  );
}
