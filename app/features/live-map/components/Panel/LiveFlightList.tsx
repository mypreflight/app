import { Fragment, useEffect, useRef, useState } from "react";
import { LiveFlightRow } from "~/features/live-map/components/Panel/LiveFlightRow";
import { LivePanelHeading } from "~/features/live-map/components/Panel/LivePanelHeading";
import { type LivePhaseGroup, ROWS_PER_PAGE } from "~/features/live-map/model/liveMap.model";
import { toHuman } from "~/i18n/translate";

type Props = {
  groups: LivePhaseGroup[];
  selectedId: string | null;
  onSelect: (flightId: string) => void;
  withHeadings: boolean;
  resetKey: string;
};

const PREFETCH_MARGIN = "320px";

export function LiveFlightList({ groups, selectedId, onSelect, withHeadings, resetKey }: Props) {
  const [shown, setShown] = useState(ROWS_PER_PAGE);
  const [shownFor, setShownFor] = useState(resetKey);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const total = groups.reduce((sum, group) => sum + group.flights.length, 0);
  const limit = shownFor === resetKey ? shown : ROWS_PER_PAGE;
  const canShowMore = limit < total;

  if (shownFor !== resetKey) {
    setShownFor(resetKey);
    setShown(ROWS_PER_PAGE);
  }

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!canShowMore || sentinel === null) return;

    const root = sentinel.closest<HTMLElement>("[data-live-panel-scroll]");
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setShown((current) => current + ROWS_PER_PAGE);
      },
      { root, rootMargin: PREFETCH_MARGIN },
    );
    observer.observe(sentinel);

    return () => observer.disconnect();
  }, [canShowMore]);

  let left = limit;

  return (
    <div>
      {groups.map((group) => {
        const rows = group.flights.slice(0, Math.max(left, 0));
        left -= rows.length;

        if (rows.length === 0) {
          return null;
        }

        return (
          <Fragment key={group.phase}>
            {withHeadings && (
              <LivePanelHeading count={group.flights.length}>{toHuman.liveMap.phase(group.phase)}</LivePanelHeading>
            )}
            <ul>
              {rows.map((flight) => (
                <li key={flight.id}>
                  <LiveFlightRow flight={flight} selected={flight.id === selectedId} onSelect={onSelect} />
                </li>
              ))}
            </ul>
          </Fragment>
        );
      })}
      {canShowMore && (
        <div ref={sentinelRef} className="py-1.5 pr-2 pl-14 text-xs text-gray-500 dark:text-gray-400">
          {(total - limit).toLocaleString("en-GB")} more as you scroll
        </div>
      )}
    </div>
  );
}
