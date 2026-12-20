import { type RefObject, useEffect } from "react";
import type { HistoryFlight } from "~/features/flight/model/flightHistory.model";

// Each row names its flight, for the globe to draw the flights the list has shown
export const HISTORY_ROW_ATTRIBUTE = "data-history-row";

// Reports the flights whose rows come into view as the list scrolls or its rows change: the list's own scrolling
// clips them from 768px, the page's below. Only rows coming into view are reported, so a row scrolling out, or the
// list hidden under an open flight on a phone, takes no route off the globe.
export function useRowsInView(
  listRef: RefObject<HTMLElement | null>,
  rows: HistoryFlight[],
  report: (flightIds: ReadonlySet<string>) => void,
): void {
  useEffect(() => {
    const list = listRef.current;
    if (list === null || rows.length === 0) return;

    const observer = new IntersectionObserver((entries) => {
      const inView = new Set(
        entries.flatMap((entry) => {
          const flightId = entry.target.getAttribute(HISTORY_ROW_ATTRIBUTE);
          return entry.isIntersecting && flightId !== null ? [flightId] : [];
        }),
      );
      if (inView.size > 0) report(inView);
    });

    for (const row of list.querySelectorAll(`[${HISTORY_ROW_ATTRIBUTE}]`)) observer.observe(row);
    return () => observer.disconnect();
  }, [listRef, rows, report]);
}
