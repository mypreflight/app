import { type RefObject, useEffect } from "react";
import type { HistoryFlight } from "~/features/flight/model/flightHistory.model";

// Each row names its flight, for the globe to draw the flights in view
export const HISTORY_ROW_ATTRIBUTE = "data-history-row";

// Reports the flights whose rows can be seen as the list scrolls or its rows change: the list's own scrolling clips
// them from 768px, the page's below. Nothing is reported while the list is hidden, so a phone that parks it under an
// open flight keeps the routes it showed.
export function useRowsInView(
  listRef: RefObject<HTMLElement | null>,
  rows: HistoryFlight[],
  hidden: boolean,
  report: (flightIds: ReadonlySet<string>) => void,
): void {
  useEffect(() => {
    const list = listRef.current;
    if (list === null || hidden || rows.length === 0) return;

    const inView = new Set<string>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const flightId = entry.target.getAttribute(HISTORY_ROW_ATTRIBUTE);
        if (flightId === null) continue;
        if (entry.isIntersecting) inView.add(flightId);
        else inView.delete(flightId);
      }
      report(new Set(inView));
    });

    for (const row of list.querySelectorAll(`[${HISTORY_ROW_ATTRIBUTE}]`)) observer.observe(row);
    return () => observer.disconnect();
  }, [listRef, rows, hidden, report]);
}
