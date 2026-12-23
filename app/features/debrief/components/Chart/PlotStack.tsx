import React, { type KeyboardEvent, type PointerEvent, type ReactNode, useId } from "react";
import { twMerge } from "tailwind-merge";
import { PLOT_TONES } from "~/features/debrief/components/Chart/plotTone";
import { usePlotGestures } from "~/features/debrief/hooks/usePlotGestures";
import { nearestPoint } from "~/features/debrief/model/calculation/moment.calculation";
import {
  focusWithin,
  isWithinDomain,
  revealInView,
  shareOf,
  viewedDomain,
  zoomView,
} from "~/features/debrief/model/calculation/zoom.calculation";
import type { ConfigurationChange, TracePoint } from "~/features/debrief/model/debrief.model";
import type { PlotDomain, PlotMark, PlotRow, PlotTick, PlotZoom } from "~/features/debrief/model/plot.model";
import { useElementSize } from "~/shared/hooks/useElementSize";
import { FIGURE_LABEL } from "~/shared/ui/Display/FigureLabel";

const LEFT = 48;
const RIGHT = 10;
const PAD = 5;
const AXIS_HEIGHT = 14;
const ROW_LABEL_HEIGHT = 16;
const ROW_GAP = 4;
const LEAST_ROW_HEIGHT = 14;
const LEAST_TICK_GAP = 13;
const LANE_PADDING = 3;
const LANE_ROW = 13;
const LANE_LABEL_WIDTH = 66;
const PAVEMENT_HEIGHT = 4;
const PAGE_STEP = 10;
const KEY_FACTOR = 1.5;

type Props = {
  label: string;
  points: TracePoint[];
  x: (point: TracePoint) => number;
  domain: PlotDomain;
  ticks: (visible: PlotDomain) => PlotTick[];
  rows: (visible: TracePoint[]) => PlotRow[];
  zoom: PlotZoom;
  marks?: PlotMark[];
  pavementFrom?: number | null;
  configuration?: ConfigurationChange[];
  at: number;
  isFitted?: boolean;
  onPick: (at: number) => void;
};

type LaneEntry = ConfigurationChange & {
  left: number;
  row: number;
};

function linePath(points: [number, number][]): string {
  return points.map(([left, top], index) => `${index === 0 ? "M" : "L"}${left.toFixed(1)} ${top.toFixed(1)}`).join("");
}

function laneEntries(changes: ConfigurationChange[], leftOf: (change: ConfigurationChange) => number): LaneEntry[] {
  const ends: number[] = [];

  return changes
    .map((change) => ({ ...change, left: leftOf(change) }))
    .sort((a, b) => a.left - b.left)
    .map((change) => {
      const free = ends.findIndex((end) => change.left > end);
      const row = free === -1 ? ends.length : free;
      ends[row] = change.left + LANE_LABEL_WIDTH;

      return { ...change, row };
    });
}

function fitRows(rows: PlotRow[], room: number): PlotRow[] {
  const taken = rows.length * (ROW_LABEL_HEIGHT + 2 * PAD) + (rows.length - 1) * ROW_GAP;
  const wanted = rows.reduce((sum, { height }) => sum + height, 0);
  const scale = (room - taken) / wanted;

  return rows.map((row) => ({ ...row, height: Math.max(LEAST_ROW_HEIGHT, Math.floor(row.height * scale)) }));
}

function readableTicks({ ticks, domain, height }: PlotRow): PlotTick[] {
  if (ticks.length < 2) {
    return ticks;
  }

  const step = Math.abs(ticks[1].value - ticks[0].value);
  const every = Math.ceil(LEAST_TICK_GAP / ((step / Math.abs(domain[1] - domain[0])) * height));

  return ticks.filter(({ value }) => Math.round(value / step) % every === 0);
}

export function PlotStack({
  label,
  points,
  x,
  domain: whole,
  ticks,
  rows: rowsFor,
  zoom,
  marks = [],
  pavementFrom = null,
  configuration = [],
  at,
  isFitted = false,
  onPick,
}: Props) {
  const { ref, width, height: room } = useElementSize<HTMLDivElement>();
  const clipId = `plot-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const right = Math.max(LEFT + 1, width - RIGHT);
  const domain = viewedDomain(whole, zoom.view);
  const left = (value: number) => LEFT + ((value - domain[0]) / (domain[1] - domain[0])) * (right - LEFT);
  const gestures = usePlotGestures({ ref, left: LEFT, width: right - LEFT, zoom });
  const isWithin = (value: number) => isWithinDomain(domain, value);
  const shown = points.filter(
    (_, index) =>
      isWithin(x(points[index])) ||
      (index > 0 && isWithin(x(points[index - 1]))) ||
      (index < points.length - 1 && isWithin(x(points[index + 1]))),
  );
  const first = points[0];
  const last = points[points.length - 1];
  const current = at < first.at || at > last.at ? null : nearestPoint(points, at);
  const cursor = current !== null && isWithin(x(current)) ? current : null;
  const lane = laneEntries(
    configuration.filter((change) => isWithin(x(nearestPoint(points, change.at)))),
    (change) => left(x(nearestPoint(points, change.at))),
  );

  const reserved = isFitted
    ? lane
    : laneEntries(
        configuration,
        (change) => LEFT + shareOf(whole, x(nearestPoint(points, change.at))) * (right - LEFT),
      );
  const laneRows = reserved.reduce((most, { row }) => Math.max(most, row + 1), 0);
  const laneHeight = laneRows === 0 ? 0 : LANE_PADDING + LANE_ROW * laneRows;
  const rows = isFitted ? fitRows(rowsFor(shown), room - AXIS_HEIGHT - laneHeight) : rowsFor(shown);
  const shownMarks = marks.filter((mark) => isWithin(mark.at));

  const pick = (event: PointerEvent<HTMLDivElement>) => {
    const offset = event.clientX - event.currentTarget.getBoundingClientRect().left;
    let nearest = shown[0] ?? first;
    let distance = Number.POSITIVE_INFINITY;

    for (const point of shown) {
      const gap = Math.abs(left(x(point)) - offset);
      if (gap < distance) {
        nearest = point;
        distance = gap;
      }
    }

    onPick(nearest.at);
  };

  const zoomFromKey = (key: string): boolean => {
    const anchor = focusWithin(zoom.view, current === null ? 1 : shareOf(whole, x(current)));

    if (key === "+" || key === "=") {
      zoom.change(zoomView(zoom.view, 1 / KEY_FACTOR, anchor, zoom.least));
      return true;
    }

    if (key === "-" || key === "_") {
      zoom.change(zoomView(zoom.view, KEY_FACTOR, anchor, zoom.least));
      return true;
    }

    if (key === "0") {
      zoom.change(null);
      return true;
    }

    return false;
  };

  const step = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!event.metaKey && !event.ctrlKey && zoomFromKey(event.key)) {
      event.preventDefault();
      return;
    }

    const index = cursor === null ? points.length - 1 : points.indexOf(cursor);
    const targets: Record<string, number> = {
      ArrowRight: index + 1,
      ArrowUp: index + 1,
      ArrowLeft: index - 1,
      ArrowDown: index - 1,
      PageUp: index + PAGE_STEP,
      PageDown: index - PAGE_STEP,
      Home: 0,
      End: points.length - 1,
    };
    const target = targets[event.key];

    if (target === undefined) {
      return;
    }

    event.preventDefault();
    const point = points[Math.min(points.length - 1, Math.max(0, target))];
    onPick(point.at);
    zoom.change(revealInView(zoom.view, shareOf(whole, x(point))));
  };

  return (
    <div
      ref={ref}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={points.length - 1}
      aria-valuenow={cursor === null ? 0 : points.indexOf(cursor)}
      aria-valuetext={
        cursor === null ? "No point selected" : rows.map((row) => `${row.label} ${row.format(cursor)}`).join(", ")
      }
      onPointerDown={(event) => gestures.press(event) || pick(event)}
      onPointerMove={(event) =>
        gestures.move(event) || ((event.pointerType === "mouse" || event.buttons > 0) && pick(event))
      }
      onPointerUp={gestures.release}
      onPointerCancel={gestures.release}
      onKeyDown={step}
      className={twMerge(
        "flex cursor-crosshair touch-pan-y select-none flex-col gap-1 rounded-lg outline-offset-4 outline-indigo-500 focus-visible:outline-2 dark:outline-indigo-400",
        isFitted && "h-full min-h-0 overflow-hidden",
        gestures.isDragging && "cursor-grabbing",
      )}
    >
      {rows.map((row, index) => {
        const isLast = index === rows.length - 1;
        const bottom = PAD + row.height;
        const tone = PLOT_TONES[row.tone];
        const top = (value: number) =>
          bottom - ((value - row.domain[0]) / (row.domain[1] - row.domain[0])) * row.height;
        const place = ([across, value]: PlotDomain): [number, number] => [left(across), top(value)];
        const segments = shown.reduce<[number, number][][]>(
          (all, point) => {
            const value = row.read(point);
            if (value === null) {
              all.push([]);
            } else {
              all[all.length - 1].push([left(x(point)), top(value)]);
            }

            return all;
          },
          [[]],
        );
        const cursorValue = cursor === null ? null : row.read(cursor);
        const height = bottom + PAD + (isLast ? AXIS_HEIGHT : 0) + (index === 0 ? laneHeight : 0);

        return (
          <div key={row.key}>
            <div className={twMerge("flex items-baseline gap-x-3", isFitted && "h-4 overflow-hidden")}>
              <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3">
                <span className="inline-flex items-center gap-1.5">
                  <span className={twMerge("h-2 w-2 rounded-xs", tone.swatch)} />
                  <span className={FIGURE_LABEL}>{row.label}</span>
                </span>
                {row.keys?.map((key) => (
                  <PlotKey key={key.label} isBand={key.isBand}>
                    {key.label}
                  </PlotKey>
                ))}
              </div>
              <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-gray-900 dark:text-gray-100">
                {cursor === null ? "" : row.format(cursor)}
              </span>
            </div>
            {width > 0 && (
              <svg width={width} height={height} aria-hidden={true} className="block font-mono">
                <defs>
                  <clipPath id={`${clipId}-${row.key}`}>
                    <rect x={LEFT} y={0} width={right - LEFT} height={bottom + PAD} />
                  </clipPath>
                </defs>
                {readableTicks(row).map((tick) => (
                  <g key={tick.value}>
                    <line
                      x1={LEFT}
                      x2={right}
                      y1={top(tick.value)}
                      y2={top(tick.value)}
                      className={
                        tick.value === 0
                          ? "stroke-gray-300 dark:stroke-gray-700"
                          : "stroke-gray-200 dark:stroke-gray-800"
                      }
                    />
                    <text
                      x={LEFT - 6}
                      y={top(tick.value)}
                      dy="0.32em"
                      textAnchor="end"
                      className="fill-gray-500 text-xs dark:fill-gray-400"
                    >
                      {tick.label}
                    </text>
                  </g>
                ))}
                <g clipPath={`url(#${clipId}-${row.key})`}>
                  {index === 0 && pavementFrom !== null && (
                    <rect
                      x={left(pavementFrom)}
                      y={top(0)}
                      width={Math.max(0, right - left(pavementFrom))}
                      height={PAVEMENT_HEIGHT}
                      className="fill-gray-600 dark:fill-gray-500"
                    />
                  )}
                  <g className="debrief-sweep">
                    <rect x={LEFT} y={0} width={right - LEFT} height={bottom + PAD} fill="none" />
                    {row.band && (
                      <path
                        d={`${linePath([...row.band.upper, ...[...row.band.lower].reverse()].map(place))}Z`}
                        className="fill-gray-500/12 dark:fill-gray-400/12"
                      />
                    )}
                    {segments.map(
                      (segment) =>
                        segment.length > 1 && (
                          <path
                            key={segment[0][0]}
                            d={`${linePath([
                              [segment[0][0], top(row.fillsFrom)],
                              ...segment,
                              [segment[segment.length - 1][0], top(row.fillsFrom)],
                            ])}Z`}
                            className={tone.area}
                          />
                        ),
                    )}
                    {row.guides?.map((guide) => (
                      <path
                        key={guide.key}
                        d={linePath(guide.points.map(place))}
                        fill="none"
                        strokeWidth={guide.isBold ? 1.5 : 1}
                        strokeDasharray="5 4"
                        className="stroke-gray-400 dark:stroke-gray-500"
                      />
                    ))}
                    {shownMarks.map((mark) => (
                      <line
                        key={mark.label}
                        x1={left(mark.at)}
                        x2={left(mark.at)}
                        y1={PAD}
                        y2={bottom}
                        strokeDasharray="2 3"
                        className="stroke-gray-400 dark:stroke-gray-500"
                      />
                    ))}
                    {segments.map(
                      (segment) =>
                        segment.length > 1 && (
                          <path
                            key={segment[0][0]}
                            d={linePath(segment)}
                            fill="none"
                            strokeWidth={2}
                            strokeLinejoin="round"
                            className={tone.stroke}
                          />
                        ),
                    )}
                  </g>
                </g>
                <g className="debrief-settle">
                  {index === 0 &&
                    lane.map((entry) => (
                      <line
                        key={`${entry.at}-${entry.kind}`}
                        x1={entry.left}
                        x2={entry.left}
                        y1={bottom}
                        y2={bottom + 8 + entry.row * LANE_ROW}
                        className="stroke-gray-400 dark:stroke-gray-500"
                      />
                    ))}
                  {index === 0 &&
                    lane.map((entry) => {
                      const isNearRight = entry.left > right - LANE_LABEL_WIDTH;

                      return (
                        <text
                          key={`${entry.at}-${entry.kind}`}
                          x={entry.left + (isNearRight ? -4 : 4)}
                          y={bottom + 13 + entry.row * LANE_ROW}
                          textAnchor={isNearRight ? "end" : "start"}
                          strokeWidth={4}
                          className="fill-gray-600 stroke-white font-sans text-xs [paint-order:stroke] dark:fill-gray-300 dark:stroke-gray-900"
                        >
                          {entry.label}
                        </text>
                      );
                    })}
                  {cursor !== null && (
                    <g>
                      <line
                        x1={left(x(cursor))}
                        x2={left(x(cursor))}
                        y1={PAD}
                        y2={bottom}
                        strokeWidth={1.5}
                        className="stroke-gray-900 dark:stroke-white"
                      />
                      {cursorValue !== null && top(cursorValue) >= 0 && top(cursorValue) <= bottom + PAD && (
                        <circle
                          cx={left(x(cursor))}
                          cy={top(cursorValue)}
                          r={4}
                          strokeWidth={2}
                          className={twMerge("fill-white dark:fill-gray-900", tone.stroke)}
                        />
                      )}
                    </g>
                  )}
                  {index === 0 &&
                    shownMarks.map((mark) => {
                      const isNearRight = left(mark.at) > right - 80;

                      return (
                        <text
                          key={mark.label}
                          x={left(mark.at) + (isNearRight ? -5 : 5)}
                          y={12}
                          textAnchor={isNearRight ? "end" : "start"}
                          strokeWidth={4}
                          className="fill-gray-600 stroke-white font-sans text-xs [paint-order:stroke] dark:fill-gray-300 dark:stroke-gray-900"
                        >
                          {mark.label}
                        </text>
                      );
                    })}
                </g>
                {isLast &&
                  ticks(domain).map((tick) => (
                    <text
                      key={tick.value}
                      x={left(tick.value)}
                      y={bottom + PAD + 11}
                      textAnchor="middle"
                      className="fill-gray-500 text-xs dark:fill-gray-400"
                    >
                      {tick.label}
                    </text>
                  ))}
              </svg>
            )}
          </div>
        );
      })}
    </div>
  );
}

type PlotKeyProps = {
  children: ReactNode;
  isBand: boolean;
};

function PlotKey({ children, isBand }: PlotKeyProps) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-300">
      <svg width={18} height={10} aria-hidden={true}>
        {isBand ? (
          <rect width={18} height={10} className="fill-gray-500/25 dark:fill-gray-400/25" />
        ) : (
          <path d="M0 5H18" strokeWidth={1.5} strokeDasharray="5 4" className="stroke-gray-400 dark:stroke-gray-500" />
        )}
      </svg>
      {children}
    </span>
  );
}
