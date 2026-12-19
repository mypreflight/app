import { Button } from "flowbite-react";
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { LuTriangleAlert } from "react-icons/lu";
import { twMerge } from "tailwind-merge";
import { FlightHistoryFilters } from "~/features/flight/components/List/History/FlightHistoryFilters";
import { FlightHistoryPanelRow } from "~/features/flight/components/List/History/FlightHistoryPanelRow";
import { useFlightHistoryStage } from "~/features/flight/hooks/useFlightHistoryStage";
import { useRowsInView } from "~/features/flight/hooks/useRowsInView";
import {
  filterHistory,
  historyMonths,
  historyOperators,
  isHistoryFiltered,
} from "~/features/flight/model/calculation/flightHistory.calculation";
import {
  HISTORY_LIST_FADE_OUT_MS,
  type HistoryFilter,
  NO_HISTORY_FILTER,
} from "~/features/flight/model/flightHistory.model";
import { formatDuration } from "~/shared/lib/time";

const SKELETON_KEYS = ["first", "second", "third", "fourth", "fifth", "sixth"];
// If the list's fade-out never reports its end, swap the rows anyway
const SWAP_FALLBACK_MS = HISTORY_LIST_FADE_OUT_MS + 80;

function SkeletonRow() {
  return (
    <li aria-hidden={true} className="flex items-center gap-3 px-4 py-3">
      <span className="size-8 shrink-0 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800" />
      <span className="flex flex-1 flex-col gap-1.5">
        <span className="h-3.5 w-24 animate-pulse rounded bg-gray-100 dark:bg-gray-800" />
        <span className="h-3 w-36 animate-pulse rounded bg-gray-100 dark:bg-gray-800" />
      </span>
    </li>
  );
}

type FailedNoticeProps = {
  title: string;
  onRetry: () => void;
};

function FailedNotice({ title, onRetry }: FailedNoticeProps) {
  return (
    <div role="alert" className="flex flex-col items-center gap-2 px-4 py-8 text-center">
      <LuTriangleAlert aria-hidden={true} className="size-5 text-gray-500 dark:text-gray-400" />
      <p className="text-sm text-gray-700 dark:text-gray-200">{title}</p>
      <Button color="light" size="sm" className="mt-1" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

function flightCount(count: number): string {
  return `${count} ${count === 1 ? "flight" : "flights"}`;
}

type Props = {
  leaving: boolean;
  parked: boolean;
};

export function FlightHistoryPanel({ leaving, parked }: Props) {
  const {
    flights,
    status,
    retry,
    filter,
    setFilter,
    shownFlights,
    hoveredId,
    setHoveredId,
    selectedId,
    open,
    setPanelInset,
    readListScroll,
    rememberListScroll,
    reportRowsInView,
  } = useFlightHistoryStage();
  const panelRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const latestFilter = useRef(filter);
  const [listedFilter, setListedFilter] = useState<HistoryFilter>(filter);
  const [isFading, setIsFading] = useState(false);
  const operators = useMemo(() => historyOperators(flights), [flights]);
  const listed = useMemo(() => filterHistory(flights, listedFilter), [flights, listedFilter]);
  const months = useMemo(() => historyMonths(listed), [listed]);
  const highlightedId = selectedId ?? hoveredId;
  const hasFlights = status === "ready" && flights.length > 0;
  useRowsInView(listRef, listed, parked, reportRowsInView);

  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (panel === null) return;

    const measure = () => {
      const overlays = window.getComputedStyle(panel).position === "absolute";
      setPanelInset(overlays ? panel.offsetLeft + panel.offsetWidth : 0);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(panel);
    window.addEventListener("resize", measure);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [setPanelInset]);

  useLayoutEffect(() => {
    const list = listRef.current;
    const scroller =
      list === null ? null : window.getComputedStyle(list).overflowY === "auto" ? list : list.closest("main");
    if (parked || scroller === null) return;

    scroller.scrollTop = readListScroll();
    const remember = () => rememberListScroll(scroller.scrollTop);
    scroller.addEventListener("scroll", remember, { passive: true });
    return () => scroller.removeEventListener("scroll", remember);
  }, [parked, readListScroll, rememberListScroll]);

  const swapRows = useCallback(() => {
    const list = listRef.current;
    if (list !== null && window.getComputedStyle(list).overflowY === "auto") list.scrollTop = 0;
    setListedFilter(latestFilter.current);
    setIsFading(false);
  }, []);

  // The rows follow the search as it is typed. Another airline, or rows coming back after nothing matched, fades
  // the list out, swaps the rows while they can't be seen and fades it back in, so the list never jumps.
  useEffect(() => {
    latestFilter.current = filter;
    if (filter === listedFilter) return;

    if (filter.operatorId !== listedFilter.operatorId || (listed.length === 0 && shownFlights.length > 0)) {
      setIsFading(true);
    } else if (!isFading) {
      setListedFilter(filter);
    }
  }, [filter, listedFilter, listed.length, shownFlights.length, isFading]);

  useEffect(() => {
    if (!isFading) return;

    const timer = window.setTimeout(swapRows, SWAP_FALLBACK_MS);
    return () => window.clearTimeout(timer);
  }, [isFading, swapRows]);

  return (
    <section
      ref={panelRef}
      data-history-panel=""
      aria-labelledby="flight-history-title"
      inert={leaving || undefined}
      className={twMerge(
        "relative z-10 mt-3 flex flex-col overflow-clip rounded-2xl border border-gray-200 bg-white transition-[opacity,translate] duration-[420ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none md:absolute md:inset-y-6 md:left-6 md:mt-0 md:w-[clamp(20rem,32%,25rem)] dark:border-gray-800 dark:bg-gray-900",
        leaving &&
          "invisible -translate-x-6 opacity-0 transition-[opacity,translate,visibility] duration-[240ms] ease-[cubic-bezier(0.4,0,1,1)]",
        parked && "max-md:hidden",
      )}
    >
      <header className="flex flex-col gap-3 border-b border-gray-200 px-4 pt-4 pb-3.5 dark:border-gray-800">
        <div className="flex items-baseline justify-between gap-3">
          <h1 id="flight-history-title" className="text-xl font-bold text-gray-900 dark:text-white">
            Flight history
          </h1>
          {hasFlights && (
            <span className="font-mono text-xs tabular-nums text-gray-500 dark:text-gray-400">
              {isHistoryFiltered(filter)
                ? `${shownFlights.length} of ${flightCount(flights.length)}`
                : flightCount(flights.length)}
            </span>
          )}
        </div>
        {hasFlights && <FlightHistoryFilters operators={operators} filter={filter} onChange={setFilter} />}
      </header>

      {status === "failed" && <FailedNotice title="Your flight history could not be loaded." onRetry={retry} />}

      {status === "ready" && flights.length === 0 && (
        <p className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
          No flights in your history yet.
        </p>
      )}

      <div
        ref={listRef}
        data-fading={isFading || undefined}
        onTransitionEnd={(event) => {
          if (isFading && event.target === event.currentTarget && event.propertyName === "opacity") swapRows();
        }}
        className="min-h-0 flex-1 transition-opacity duration-[160ms] ease-out data-fading:opacity-0 data-fading:duration-100 data-fading:ease-in md:overflow-y-auto md:overscroll-contain"
      >
        {status === "loading" && (
          <ol aria-busy={true}>
            {SKELETON_KEYS.map((key) => (
              <SkeletonRow key={key} />
            ))}
          </ol>
        )}

        {hasFlights && listed.length === 0 && (
          <p className="px-6 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
            No flights match.{" "}
            <button
              type="button"
              onClick={() => setFilter(NO_HISTORY_FILTER)}
              className="font-semibold text-indigo-600 hover:underline focus-visible:underline focus-visible:outline-none dark:text-indigo-400"
            >
              Clear the filter
            </button>
          </p>
        )}

        {months.map((month) => (
          <section key={month.key} aria-labelledby={`flight-history-month-${month.key}`}>
            <h2
              id={`flight-history-month-${month.key}`}
              className="sticky top-0 z-10 flex items-baseline justify-between gap-3 border-b border-gray-200 bg-gray-50 px-4 pt-[7px] pb-1.5 dark:border-gray-800 dark:bg-gray-800"
            >
              <span className="text-xs font-bold tracking-[0.08em] text-gray-500 uppercase dark:text-gray-400">
                {month.label}
              </span>
              <span className="text-xs text-gray-500 dark:text-gray-400">
                <span className="font-mono text-gray-700 dark:text-gray-200">{month.flights.length}</span>{" "}
                {month.flights.length === 1 ? "flight" : "flights"}
                {month.blockMinutes > 0 && (
                  <>
                    {" · "}
                    <span className="font-mono text-gray-700 dark:text-gray-200">
                      {formatDuration(month.blockMinutes)}
                    </span>
                  </>
                )}
              </span>
            </h2>
            <ol className="divide-y divide-gray-100 dark:divide-gray-800">
              {month.flights.map((flight) => (
                <FlightHistoryPanelRow
                  key={flight.id}
                  flight={flight}
                  highlighted={flight.id === highlightedId}
                  onHover={setHoveredId}
                  onOpen={open}
                />
              ))}
            </ol>
          </section>
        ))}
      </div>
    </section>
  );
}
