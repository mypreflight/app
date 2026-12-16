import React, { useLayoutEffect, useState } from "react";
import { Link } from "react-router";
import { twMerge } from "tailwind-merge";
import { historyFlightPath } from "~/features/flight/model/mapper/historyView.mapper";
import type { ActivityTimeline, TimelineFlight, TimelineGround } from "~/features/stats/model/activityTimeline.model";
import { useElementSize } from "~/shared/hooks/useElementSize";
import { prefersReducedMotion } from "~/shared/lib/reducedMotion";
import { formatDuration, padZero } from "~/shared/lib/time";
import { dateToIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";
import { dateToIcaoTime } from "~/shared/ui/Date/FormattedIcaoTime";
import { TINTED_FIGURE, TINTED_MUTED, TINTED_TILE, TINTED_TITLE } from "~/shared/ui/Layout/tintedCardLayout";

const PEN_MS = 1800;
const SHORTEST_GROWTH_MS = 120;
const PILL_ROOM = 52;
const DURATION_ROOM = 46;
const NOW_LABEL_HALF = 26;
const LABEL_GAP = 10;
const WEEKDAY = new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "UTC" });

function stamp(date: Date): string {
  return `${dateToIcaoDate(date)} ${dateToIcaoTime(date)}z`;
}

function compactDuration(minutes: number): string {
  return `${Math.floor(minutes / 60)}h${padZero(minutes % 60)}`;
}

function flightsLabel(count: number): string {
  return count === 1 ? "1 flight" : `${count} flights`;
}

function labelWidth(flight: TimelineFlight): number {
  return Math.max(flight.flightNumber.length * 7.4, 62);
}

function labelledFlights(flights: TimelineFlight[], width: number, now: number): Set<string> {
  const labelled = new Set<string>();
  const nowLeft = now * width - NOW_LABEL_HALF - LABEL_GAP;
  let free = 0;

  for (const flight of flights) {
    const left = Math.min(flight.at * width, width - labelWidth(flight));
    const right = left + labelWidth(flight);

    if (left >= free && right <= nowLeft) {
      labelled.add(flight.id);
      free = right + LABEL_GAP;
    }
  }

  return labelled;
}

function groundSentence(grounds: TimelineGround[]): string {
  const stays = grounds.map(({ iataCode, from, until }) => {
    if (from === null && until !== null) {
      return `at ${iataCode} until ${stamp(until)}`;
    }
    if (from !== null && until === null) {
      return `at ${iataCode} since ${stamp(from)}`;
    }
    return from !== null && until !== null ? `at ${iataCode} from ${stamp(from)} to ${stamp(until)}` : `at ${iataCode}`;
  });

  return stays.length === 0 ? "" : `On the ground ${stays.join(", ")}.`;
}

type FlightBarProps = {
  flight: TimelineFlight;
  width: number;
};

function FlightBar({ flight, width }: FlightBarProps) {
  const route = `${flight.fromIata} → ${flight.toIata}`;
  const times = `${stamp(flight.offBlock)} → ${stamp(flight.onBlock)}`;
  const tipOnRight = flight.at > 0.6;

  return (
    <Link
      to={historyFlightPath(flight.id)}
      viewTransition
      data-from={flight.at}
      data-span={flight.span}
      aria-label={`${flight.flightNumber}, ${flight.fromIata} to ${flight.toIata}, ${stamp(flight.offBlock)} to ${stamp(flight.onBlock)}, ${formatDuration(flight.blockMinutes)} block`}
      className={twMerge(
        "week-bar group absolute top-[50px] z-[2] flex h-4 min-w-1 origin-left items-center justify-center rounded bg-indigo-500 text-white transition-colors before:absolute before:-inset-x-1 before:-inset-y-3 before:content-[''] hover:bg-indigo-400 focus:outline-none focus-visible:bg-indigo-400 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white motion-reduce:transition-none dark:focus-visible:ring-indigo-300 dark:focus-visible:ring-offset-gray-950",
        flight.clippedStart && "rounded-s-none",
      )}
      style={{ left: `${flight.at * 100}%`, width: `${flight.span * 100}%` }}
    >
      {flight.span * width >= DURATION_ROOM && (
        <span aria-hidden={true} className="font-mono text-[11px] font-semibold tracking-tight">
          {compactDuration(flight.blockMinutes)}
        </span>
      )}
      <span
        aria-hidden={true}
        className={twMerge(
          "pointer-events-none absolute bottom-[calc(100%+10px)] z-[5] hidden flex-col gap-0.5 whitespace-nowrap rounded-lg border border-gray-200 bg-white px-2.5 py-2 text-left text-xs text-gray-700 shadow-lg group-hover:flex group-focus-visible:flex dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300",
          tipOnRight ? "right-0" : "left-0",
        )}
      >
        <b className="font-mono font-bold text-gray-900 dark:text-white">
          {flight.flightNumber} · {route}
        </b>
        <span className="font-mono">{times}</span>
        <span>{formatDuration(flight.blockMinutes)} block</span>
      </span>
    </Link>
  );
}

type Props = {
  timeline: ActivityTimeline;
  loading: boolean;
  failed: boolean;
  reveal: boolean;
};

export function WeekTimeline({ timeline, loading, failed, reveal }: Props) {
  const { ref, width } = useElementSize<HTMLDivElement>();
  const [pending, setPending] = useState(() => !prefersReducedMotion());

  useLayoutEffect(() => {
    const track = ref.current;

    if (!pending || !reveal || loading || track === null) {
      return;
    }

    const reach = Math.max(timeline.now, 0.01);
    const settle = (animation: Animation) => {
      animation.onfinish = () => animation.cancel();
    };

    for (const line of track.querySelectorAll<HTMLElement>(".week-line")) {
      settle(
        line.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)" }], {
          duration: PEN_MS,
          easing: "linear",
          fill: "both",
        }),
      );
    }
    for (const bar of track.querySelectorAll<HTMLElement>(".week-bar")) {
      const from = Number(bar.dataset.from);
      const span = Number(bar.dataset.span);
      settle(
        bar.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], {
          delay: (from / reach) * PEN_MS,
          duration: Math.max((span / reach) * PEN_MS, SHORTEST_GROWTH_MS),
          easing: "linear",
          fill: "both",
        }),
      );
    }
    for (const mark of track.querySelectorAll<HTMLElement>("[data-at]")) {
      settle(
        mark.animate([{ opacity: 0 }, { opacity: 1 }], {
          delay: (Math.min(Number(mark.dataset.at), reach) / reach) * PEN_MS,
          duration: 320,
          easing: "ease-out",
          fill: "both",
        }),
      );
    }
    setPending(false);
  }, [pending, reveal, loading, timeline, ref]);

  const { flights, now } = timeline;
  const labelled = labelledFlights(flights, width, now);
  const nowLeft = Math.min(Math.max(now * width, NOW_LABEL_HALF), width - NOW_LABEL_HALF);

  return (
    <div className={twMerge(TINTED_TILE, "px-3 pb-2.5 pt-3")}>
      <div className="flex items-baseline justify-between gap-2">
        <h3 className={TINTED_TITLE}>Last 7 days</h3>
        {!loading && !failed && (
          <span className={TINTED_MUTED}>
            {flights.length === 0 ? (
              "No flights"
            ) : (
              <>
                <span className={twMerge(TINTED_FIGURE, "text-xs")}>{formatDuration(timeline.blockMinutes)}</span> block
                · {flightsLabel(flights.length)}
              </>
            )}
          </span>
        )}
      </div>
      {failed ? (
        <p className={twMerge(TINTED_MUTED, "py-8 text-center")}>
          Your recent flights could not be loaded. Reload the page to try again.
        </p>
      ) : (
        <>
          {!loading && <p className="sr-only">{groundSentence(timeline.grounds)}</p>}
          <div
            ref={ref}
            data-pending={pending ? "" : undefined}
            className={twMerge(
              "week-track relative mx-0 mb-0.5 mt-1.5 h-[104px]",
              loading && "animate-pulse motion-reduce:animate-none",
            )}
          >
            {timeline.days.map((day) => (
              <div
                key={day.at}
                className="absolute inset-y-0 border-s border-gray-200 first:border-transparent dark:border-white/[0.06]"
                style={{ left: `${day.at * 100}%`, width: `${100 / 7}%` }}
              >
                <span
                  className={twMerge(
                    "absolute bottom-0 left-2 whitespace-nowrap text-xs",
                    day.today ? "font-bold text-gray-900 dark:text-white" : "text-gray-500 dark:text-gray-400",
                  )}
                >
                  <span className="me-1 font-mono">{padZero(day.date.getUTCDate())}</span>
                  <span className="hidden @min-[520px]/activity:inline">
                    {day.today ? "Today" : WEEKDAY.format(day.date)}
                  </span>
                </span>
              </div>
            ))}

            {!loading && (
              <>
                <div
                  className="week-line absolute left-0 top-[57px] h-0.5 rounded-full bg-indigo-300/70 dark:bg-indigo-200/30"
                  style={{ width: `${now * 100}%` }}
                />
                {timeline.grounds
                  .filter((ground) => ground.span * width >= PILL_ROOM)
                  .map((ground) => (
                    <span
                      key={`${ground.iataCode}-${ground.at}`}
                      data-at={ground.at}
                      aria-hidden={true}
                      className="absolute top-[49px] h-[18px] -translate-x-1/2 rounded-full border border-gray-300 bg-white px-[7px] font-mono text-[11px] font-semibold leading-4 text-indigo-900 dark:border-gray-700 dark:bg-[#0f1424] dark:text-indigo-200"
                      style={{ left: `${ground.at * 100}%` }}
                    >
                      {ground.iataCode}
                    </span>
                  ))}
                {flights
                  .filter((flight) => labelled.has(flight.id))
                  .map((flight) => (
                    <div
                      key={`label-${flight.id}`}
                      data-at={flight.at}
                      aria-hidden={true}
                      className="pointer-events-none absolute top-1.5 flex flex-col whitespace-nowrap"
                      style={{ left: `${Math.min(flight.at * width, width - labelWidth(flight))}px` }}
                    >
                      <span className="font-mono text-xs font-bold text-gray-900 dark:text-white">
                        {flight.flightNumber}
                      </span>
                      <span className="font-mono text-[11px] leading-[14px] text-gray-500 dark:text-gray-400">
                        {flight.fromIata} → {flight.toIata}
                      </span>
                    </div>
                  ))}
                {flights.map((flight) => (
                  <FlightBar key={flight.id} flight={flight} width={width} />
                ))}
                <div
                  data-at={now}
                  aria-hidden={true}
                  className="absolute top-[38px] h-10 border-s border-gray-900 dark:border-white"
                  style={{ left: `${now * 100}%` }}
                />
                <div
                  data-at={now}
                  aria-hidden={true}
                  className="pointer-events-none absolute top-1.5 flex -translate-x-1/2 flex-col items-center whitespace-nowrap"
                  style={{ left: `${nowLeft}px` }}
                >
                  <span className="text-xs font-semibold text-gray-900 dark:text-white">Now</span>
                  <span className="font-mono text-[11px] leading-[14px] text-gray-500 dark:text-gray-400">
                    {dateToIcaoTime(new Date())}z
                  </span>
                </div>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
