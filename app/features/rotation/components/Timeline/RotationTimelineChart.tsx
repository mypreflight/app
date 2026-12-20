import React, { useLayoutEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { twMerge } from "tailwind-merge";
import { rotationTimeline } from "~/features/rotation/model/calculation/rotationTimeline.calculation";
import {
  TIMELINE_HOUR_ROOM,
  type TimedLeg,
  type TimelineBar,
  type TimelineSize,
  type TimelineStation,
} from "~/features/rotation/model/rotationTimeline.model";
import { useElementSize } from "~/shared/hooks/useElementSize";
import { useFirstSight } from "~/shared/hooks/useFirstSight";
import { prefersReducedMotion } from "~/shared/lib/reducedMotion";
import { formatCompactDuration } from "~/shared/lib/time";
import { dateToIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";
import { dateToIcaoTime } from "~/shared/ui/Date/FormattedIcaoTime";

const PEN_MS = 1400;
const SHORTEST_GROWTH_MS = 140;
const LABEL_GAP = 12;
const NOW_LABEL_ROOM = 92;
const DAY_LABEL_ROOM = 64;

const SIZES = {
  hero: {
    track: "h-[154px]",
    station: "top-5 text-2xl",
    charWidth: 14.4,
    scheduled: "top-[58px] h-12 rounded-lg",
    bar: "top-[66px] h-8 rounded-md",
    stop: "top-[77px] h-2.5",
    stopLabel: "top-[92px]",
    now: "top-[50px] bottom-[23px]",
    numberRoom: 64,
    blockRoom: 150,
  },
  row: {
    track: "h-[50px]",
    station: "top-0 text-lg",
    charWidth: 10.8,
    scheduled: "",
    bar: "top-[30px] h-4 rounded",
    stop: "top-[35px] h-1.5",
    stopLabel: "",
    now: "top-6 bottom-0",
    numberRoom: Number.POSITIVE_INFINITY,
    blockRoom: Number.POSITIVE_INFINITY,
  },
} as const;

type PlacedStation = TimelineStation & {
  left: number;
};

function stationLeft(station: TimelineStation, width: number, labelWidth: number): number {
  const x = station.at * width;

  if (station.edge === "end") {
    return Math.min(width - labelWidth, x - labelWidth);
  }

  return Math.max(0, Math.min(x, width - labelWidth));
}

function placedStations(stations: TimelineStation[], width: number, charWidth: number): PlacedStation[] {
  const widthOf = (station: TimelineStation) => station.iataCode.length * charWidth;
  const last = stations.at(-1);
  const lastLeft = last === undefined ? width : stationLeft(last, width, widthOf(last));
  const placed: PlacedStation[] = [];
  let free = 0;

  for (const station of stations) {
    const labelWidth = widthOf(station);
    const left = stationLeft(station, width, labelWidth);
    const isLast = station === last;
    const fits = left >= free && (isLast || left + labelWidth + LABEL_GAP <= lastLeft);

    if (fits || isLast) {
      placed.push({ ...station, left });
      free = left + labelWidth + LABEL_GAP;
    }
  }

  return placed;
}

function stamp(date: Date): string {
  return `${dateToIcaoDate(date)} ${dateToIcaoTime(date)}z`;
}

function barLabel(bar: TimelineBar): string {
  const route = `${bar.flightNumber}, ${bar.fromIata} to ${bar.toIata}`;

  if (bar.stage === "cancelled") {
    return `${route}, cancelled`;
  }

  const times = `off-block ${bar.offBlock.provenance === "actual" ? "" : `${bar.offBlock.provenance} `}${stamp(bar.offBlock.time)}, on-block ${bar.onBlock.provenance === "actual" ? "" : `${bar.onBlock.provenance} `}${stamp(bar.onBlock.time)}`;

  return `${route}, ${times}, ${formatCompactDuration(bar.blockMinutes)} block`;
}

type BarBodyProps = {
  bar: TimelineBar;
  size: TimelineSize;
  pixels: number;
};

function BarBody({ bar, size, pixels }: BarBodyProps) {
  const sizing = SIZES[size];
  const showNumber = pixels >= sizing.numberRoom;
  const showBlock = pixels >= sizing.blockRoom;
  const solid = bar.stage === "flown" || bar.stage === "flying";

  return (
    <>
      {bar.stage === "flying" && (
        <span
          aria-hidden={true}
          className="absolute inset-y-0 right-0 rounded-e-[inherit] border-2 border-s-0 border-dashed border-indigo-400 bg-indigo-50/70 dark:border-indigo-300/60 dark:bg-indigo-950/50"
          style={{ left: `${bar.flownShare * 100}%` }}
        />
      )}
      {solid && (
        <span
          aria-hidden={true}
          className={twMerge(
            "absolute inset-y-0 left-0 rounded-s-[inherit] bg-indigo-600 transition-colors group-hover:bg-indigo-700 dark:bg-indigo-500 dark:group-hover:bg-indigo-400",
            bar.flownShare >= 1 && "rounded-e-[inherit]",
          )}
          style={{ width: `${bar.flownShare * 100}%` }}
        />
      )}
      {(showNumber || showBlock) && (
        <span
          aria-hidden={true}
          className={twMerge(
            "relative flex min-w-0 items-baseline gap-2 truncate px-2.5 font-mono tabular-nums",
            solid ? "text-white" : "text-indigo-900 dark:text-indigo-100",
            bar.stage === "cancelled" && "text-gray-600 line-through dark:text-gray-400",
            size === "row" && "px-1.5",
          )}
        >
          {showNumber && <b className="text-sm font-bold">{bar.flightNumber}</b>}
          {showBlock && <span className="text-xs">{formatCompactDuration(bar.blockMinutes)}</span>}
        </span>
      )}
    </>
  );
}

type ShellProps = {
  bar: TimelineBar;
  size: TimelineSize;
  pixels: number;
  href: string | null;
  highlighted: boolean;
  onHighlight?: (legId: string | null) => void;
};

function TimelineBarShell({ bar, size, pixels, href, highlighted, onHighlight }: ShellProps) {
  const className = twMerge(
    "group absolute z-[1] flex min-w-1 origin-left items-center overflow-hidden",
    SIZES[size].bar,
    bar.stage === "planned" &&
      "border-2 border-dashed border-indigo-400 bg-indigo-50/70 dark:border-indigo-300/60 dark:bg-indigo-950/50",
    bar.stage === "cancelled" &&
      "border border-dashed border-gray-300 bg-gray-100 dark:border-gray-700 dark:bg-gray-800/60",
    highlighted &&
      "ring-2 ring-indigo-400 ring-offset-2 ring-offset-white dark:ring-indigo-300 dark:ring-offset-gray-900",
    href !== null &&
      "focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-gray-900",
  );
  const shared = {
    className,
    style: { left: `${bar.at * 100}%`, width: `${bar.span * 100}%` },
    "data-sweep-bar": "",
    "data-stage": bar.stage,
    "data-highlighted": highlighted || undefined,
    "data-from": bar.at,
    "data-span": bar.span,
    onMouseEnter: () => onHighlight?.(bar.legId),
    onMouseLeave: () => onHighlight?.(null),
    onFocus: () => onHighlight?.(bar.legId),
    onBlur: () => onHighlight?.(null),
  };
  const body = <BarBody bar={bar} size={size} pixels={pixels} />;

  if (href === null) {
    return <span {...shared}>{body}</span>;
  }

  return (
    <Link to={href} viewTransition aria-label={barLabel(bar)} {...shared}>
      {body}
    </Link>
  );
}

type Props = {
  legs: TimedLeg[];
  now: Date;
  size: TimelineSize;
  highlightedLegId?: string | null;
  onHighlight?: (legId: string | null) => void;
  legHref?: (legId: string) => string | null;
  sweep?: boolean;
  transitionName?: string;
  className?: string;
};

export function RotationTimelineChart({
  legs,
  now,
  size,
  highlightedLegId = null,
  onHighlight,
  legHref,
  sweep = false,
  transitionName,
  className,
}: Props) {
  const { ref, width } = useElementSize<HTMLDivElement>();
  const seen = useFirstSight(ref);
  const [pending, setPending] = useState(() => sweep && !prefersReducedMotion());
  const sizing = SIZES[size];
  const timeline = useMemo(
    () => rotationTimeline(legs, now, Math.max(2, Math.floor(width / TIMELINE_HOUR_ROOM)), size === "hero"),
    [legs, now, width, size],
  );
  const stations = useMemo(
    () => (timeline === null ? [] : placedStations(timeline.stations, width, sizing.charWidth)),
    [timeline, width, sizing.charWidth],
  );

  useLayoutEffect(() => {
    const track = ref.current;

    if (!pending || !seen || track === null || width === 0) {
      return;
    }

    const settle = (animation: Animation) => {
      animation.onfinish = () => animation.cancel();
    };

    for (const bar of track.querySelectorAll<HTMLElement>("[data-sweep-bar]")) {
      settle(
        bar.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], {
          delay: Number(bar.dataset.from) * PEN_MS,
          duration: Math.max(Number(bar.dataset.span) * PEN_MS, SHORTEST_GROWTH_MS),
          easing: "cubic-bezier(0.33, 0, 0.67, 1)",
          fill: "both",
        }),
      );
    }
    for (const mark of track.querySelectorAll<HTMLElement>("[data-sweep-at]")) {
      settle(
        mark.animate([{ opacity: 0 }, { opacity: 1 }], {
          delay: Number(mark.dataset.sweepAt) * PEN_MS,
          duration: 320,
          easing: "cubic-bezier(0.16, 1, 0.3, 1)",
          fill: "both",
        }),
      );
    }
    setPending(false);
  }, [pending, seen, width, ref]);

  if (timeline === null) {
    return null;
  }

  const nowLabelOnLeft = timeline.now !== null && timeline.now * width > width - NOW_LABEL_ROOM;

  return (
    <div
      ref={ref}
      className={twMerge(
        "relative select-none",
        sizing.track,
        pending && "[&_[data-sweep-at]]:opacity-0 [&_[data-sweep-bar]]:opacity-0",
        className,
      )}
      style={transitionName === undefined ? undefined : { viewTransitionName: transitionName }}
    >
      {size === "hero" &&
        timeline.days.map((day) => (
          <div
            key={day.label}
            aria-hidden={true}
            className="absolute top-0 bottom-[23px]"
            style={{ left: `${day.at * 100}%` }}
          >
            {day.at > 0 && (
              <span className="absolute top-[50px] bottom-0 border-s border-dashed border-gray-300 dark:border-gray-700" />
            )}
            <span
              className={twMerge(
                "absolute top-0 whitespace-nowrap font-mono text-xs font-semibold text-gray-500 dark:text-gray-400",
                (1 - day.at) * width < DAY_LABEL_ROOM ? "right-1.5" : "left-1.5",
              )}
            >
              {day.label}
            </span>
          </div>
        ))}

      {stations.map((station) => (
        <span
          key={station.key}
          aria-hidden={true}
          data-sweep-at={station.at}
          className={twMerge(
            "absolute whitespace-nowrap font-mono font-bold leading-none text-gray-900 dark:text-white",
            sizing.station,
          )}
          style={{ left: station.left }}
        >
          {station.iataCode}
        </span>
      ))}

      {timeline.stops.map((stop) => (
        <React.Fragment key={stop.key}>
          <span
            aria-hidden={true}
            data-sweep-at={stop.at}
            className={twMerge("absolute rounded-full bg-gray-200 dark:bg-gray-700", sizing.stop)}
            style={{ left: `calc(${stop.at * 100}% + 4px)`, width: `calc(${stop.span * 100}% - 8px)` }}
          />
          {size === "hero" && stop.span * width >= 64 && (
            <span
              aria-hidden={true}
              data-sweep-at={stop.at}
              className={twMerge(
                "absolute -translate-x-1/2 whitespace-nowrap font-mono text-xs text-gray-600 tabular-nums dark:text-gray-400",
                sizing.stopLabel,
              )}
              style={{ left: `${(stop.at + stop.span / 2) * 100}%` }}
            >
              {formatCompactDuration(stop.minutes)}
            </span>
          )}
        </React.Fragment>
      ))}

      {size === "hero" &&
        timeline.bars
          .filter((bar) => bar.stage === "flown" || bar.stage === "flying")
          .map((bar) => (
            <span
              key={`scheduled-${bar.legId}`}
              aria-hidden={true}
              data-sweep-at={bar.scheduledAt}
              className={twMerge(
                "absolute border border-indigo-300 bg-indigo-50/70 dark:border-indigo-400/40 dark:bg-indigo-950/40",
                sizing.scheduled,
              )}
              style={{ left: `${bar.scheduledAt * 100}%`, width: `${bar.scheduledSpan * 100}%` }}
            />
          ))}

      {timeline.bars.map((bar) => (
        <TimelineBarShell
          key={bar.legId}
          bar={bar}
          size={size}
          pixels={bar.span * width}
          href={legHref?.(bar.legId) ?? null}
          highlighted={highlightedLegId === bar.legId}
          onHighlight={onHighlight}
        />
      ))}

      {timeline.now !== null && (
        <div
          aria-hidden={true}
          data-sweep-at={timeline.now}
          className={twMerge("absolute z-[2] w-0.5 rounded-full bg-gray-900 dark:bg-white", sizing.now)}
          style={{ left: `${timeline.now * 100}%` }}
        >
          {size === "hero" && (
            <span
              className={twMerge(
                "absolute bottom-0 whitespace-nowrap rounded bg-white/90 px-1 font-mono text-xs font-bold text-gray-900 tabular-nums dark:bg-gray-900/90 dark:text-white",
                nowLabelOnLeft ? "right-1" : "left-1",
              )}
            >
              Now {dateToIcaoTime(now)}z
            </span>
          )}
        </div>
      )}

      {size === "hero" && (
        <div
          aria-hidden={true}
          className="absolute inset-x-0 bottom-0 h-[23px] border-t border-gray-300 dark:border-gray-700"
        >
          {timeline.hours.map((hour) => (
            <span
              key={hour.at}
              className="absolute top-1 -translate-x-1/2 font-mono text-xs text-gray-500 tabular-nums dark:text-gray-400"
              style={{ left: `clamp(12px, ${hour.at * 100}%, calc(100% - 12px))` }}
            >
              {hour.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
