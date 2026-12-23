import React, { useId } from "react";
import { twMerge } from "tailwind-merge";
import { usePlotGestures } from "~/features/debrief/hooks/usePlotGestures";
import { nearestPoint } from "~/features/debrief/model/calculation/moment.calculation";
import { ticksWithin } from "~/features/debrief/model/calculation/plot.calculation";
import { isWithinDomain, viewedDomain } from "~/features/debrief/model/calculation/zoom.calculation";
import type { RunwayFrame, SpeedMark, TracePoint } from "~/features/debrief/model/debrief.model";
import type { PlotZoom } from "~/features/debrief/model/plot.model";
import { useElementSize } from "~/shared/hooks/useElementSize";

const TOP = 30;
const DEPTH = 92;
const VERGE = 26;
const AXIS_HEIGHT = 38;
const MARGIN = 14;
const TICK_GAP = 74;
const TOUCHDOWN_ZONE_M = 900;
const AIMING_POINT_M = 311;
const AIMING_POINT_LENGTH_M = 45;
const AIMING_POINT_LEAST_M = 1200;
const THRESHOLD_BARS = 8;
const THRESHOLD_BAR_M = 36;
const DASH_M = 60;
const LABEL_WIDTH = 46;

type Props = {
  frame: RunwayFrame;
  points: TracePoint[];
  keyPoint: TracePoint;
  keyLabel: string;
  speedMarks?: SpeedMark[];
  exit?: TracePoint | null;
  showsTouchdownZone: boolean;
  at: number;
  zoom: PlotZoom;
};

function linePath(points: [number, number][]): string {
  return points.map(([left, top], index) => `${index === 0 ? "M" : "L"}${left.toFixed(1)} ${top.toFixed(1)}`).join("");
}

function describeStretch(stretch: number): string {
  if (stretch >= 1.5) {
    return `. Width drawn ${Math.round(stretch)}× larger`;
  }

  return stretch <= 1 / 1.5 ? `. Length drawn ${Math.round(1 / stretch)}× larger` : "";
}

export function RunwayTrack({
  frame,
  points,
  keyPoint,
  keyLabel,
  speedMarks = [],
  exit = null,
  showsTouchdownZone,
  at,
  zoom,
}: Props) {
  const { ref, width } = useElementSize<HTMLDivElement>();
  const clipId = `runway-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const gestures = usePlotGestures({ ref, left: MARGIN, width: Math.max(1, width - 2 * MARGIN), zoom });
  const { pavementStart, pavementEnd, runway } = frame;

  if (runway === null) {
    return null;
  }

  const length = pavementEnd - pavementStart;
  const [from, to] = viewedDomain([pavementStart, pavementEnd], zoom.view);
  const left = (along: number) => MARGIN + ((along - from) / (to - from)) * (width - 2 * MARGIN);
  const isWithin = (along: number) => isWithinDomain([from, to], along);
  const top = (right: number) => TOP + VERGE + DEPTH / 2 + (right / frame.width) * DEPTH;
  const pavementTop = top(-frame.width / 2);
  const height = TOP + VERGE * 2 + DEPTH + AXIS_HEIGHT;
  const stretch = DEPTH / frame.width / ((width - 2 * MARGIN) / (to - from));
  const current = at < points[0].at || at > points[points.length - 1].at ? null : nearestPoint(points, at);
  const ticks = ticksWithin([Math.max(0, from), to], Math.max(2, Math.floor(width / TICK_GAP)), (value) =>
    value.toLocaleString("en-US"),
  );
  const dashes = Math.floor(length / (DASH_M * 2));
  const labels = [
    { key: "key", along: keyPoint.along, text: keyLabel, isStrong: true },
    ...speedMarks.map(({ knots, point }) => ({
      key: `${knots}`,
      along: point.along,
      text: `${knots} kt`,
      isStrong: false,
    })),
    ...(exit === null ? [] : [{ key: "exit", along: exit.along, text: "Exit", isStrong: false }]),
  ];
  const within = labels.filter(({ along }) => isWithin(along));
  const shown = within.filter(({ along }, index) =>
    within
      .slice(0, index)
      .every(
        (earlier) => Math.abs(left(earlier.along) - left(along)) > (earlier.isStrong ? LABEL_WIDTH * 1.5 : LABEL_WIDTH),
      ),
  );

  return (
    <div
      ref={ref}
      onPointerDown={gestures.press}
      onPointerMove={gestures.move}
      onPointerUp={gestures.release}
      onPointerCancel={gestures.release}
      className={twMerge(
        "touch-pan-y select-none",
        zoom.view !== null && "cursor-grab",
        gestures.isDragging && "cursor-grabbing",
      )}
    >
      {width > 0 && (
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={`Runway ${runway.designator} from above, with the path over it`}
          className="block font-mono"
        >
          <defs>
            <clipPath id={clipId}>
              <rect x={MARGIN} y={TOP} width={Math.max(0, width - 2 * MARGIN)} height={DEPTH + VERGE * 2} />
            </clipPath>
          </defs>
          <g clipPath={`url(#${clipId})`}>
            <rect
              x={left(pavementStart)}
              y={pavementTop}
              width={left(pavementEnd) - left(pavementStart)}
              height={DEPTH}
              className="fill-gray-600 dark:fill-gray-700"
            />
            {showsTouchdownZone && (
              <rect
                x={left(0)}
                y={pavementTop}
                width={left(Math.min(TOUCHDOWN_ZONE_M, pavementEnd / 3)) - left(0)}
                height={DEPTH}
                className="fill-indigo-400/25 dark:fill-indigo-400/20"
              />
            )}
            {pavementStart < -THRESHOLD_BAR_M && (
              <line
                x1={left(0)}
                x2={left(0)}
                y1={pavementTop}
                y2={pavementTop + DEPTH}
                strokeWidth={2}
                className="stroke-white/80"
              />
            )}
            {Array.from({ length: THRESHOLD_BARS }, (_, index) => index).map((index) => (
              <rect
                key={index}
                x={left(6)}
                y={pavementTop + 6 + (index + 0.25) * ((DEPTH - 12) / THRESHOLD_BARS)}
                width={Math.max(3, left(THRESHOLD_BAR_M) - left(6))}
                height={(DEPTH - 12) / THRESHOLD_BARS / 2}
                className="fill-white/80"
              />
            ))}
            {pavementEnd >= AIMING_POINT_LEAST_M &&
              [-1, 1].map((side) => (
                <rect
                  key={side}
                  x={left(AIMING_POINT_M)}
                  y={top(0) + side * DEPTH * 0.24 - 5}
                  width={Math.max(4, left(AIMING_POINT_LENGTH_M) - left(0))}
                  height={10}
                  className="fill-white/80"
                />
              ))}
            {Array.from({ length: dashes }, (_, index) => pavementStart + index * DASH_M * 2 + DASH_M / 2)
              .filter((along) => along > THRESHOLD_BAR_M * 2)
              .map((along) => (
                <line
                  key={along}
                  x1={left(along)}
                  x2={left(along + DASH_M)}
                  y1={top(0)}
                  y2={top(0)}
                  strokeWidth={1}
                  className="stroke-white/60"
                />
              ))}
            <path
              d={linePath(points.map(({ along, right }) => [left(along), top(right)]))}
              fill="none"
              strokeWidth={5}
              strokeLinejoin="round"
              className="stroke-gray-900/40"
            />
            <path
              d={linePath(points.map(({ along, right }) => [left(along), top(right)]))}
              fill="none"
              strokeWidth={2.5}
              strokeLinejoin="round"
              className="stroke-indigo-300"
            />
            {speedMarks.map(({ knots, point }) => (
              <circle
                key={knots}
                cx={left(point.along)}
                cy={top(point.right)}
                r={3}
                className="fill-white stroke-gray-900/40"
              />
            ))}
          </g>
          {shown.map(({ key, along, text, isStrong }) => (
            <g key={key}>
              <line
                x1={left(along)}
                x2={left(along)}
                y1={TOP - 8}
                y2={pavementTop - 2}
                className="stroke-gray-400 dark:stroke-gray-500"
              />
              <text
                x={Math.min(width - LABEL_WIDTH / 2, Math.max(LABEL_WIDTH / 2, left(along)))}
                y={TOP - 14}
                textAnchor="middle"
                className={
                  isStrong
                    ? "fill-gray-900 font-sans text-xs font-semibold dark:fill-gray-100"
                    : "fill-gray-600 text-xs dark:fill-gray-300"
                }
              >
                {text}
              </text>
            </g>
          ))}
          {isWithin(keyPoint.along) && (
            <circle
              cx={left(keyPoint.along)}
              cy={top(keyPoint.right)}
              r={6}
              strokeWidth={2.5}
              className="fill-indigo-600 stroke-white"
            />
          )}
          {current !== null && current !== keyPoint && isWithin(current.along) && (
            <circle
              cx={left(current.along)}
              cy={Math.min(TOP + DEPTH + VERGE * 2, Math.max(TOP, top(current.right)))}
              r={4}
              strokeWidth={2}
              className="fill-white stroke-indigo-500"
            />
          )}
          {ticks.map(({ value, label }) => (
            <g key={value}>
              <line
                x1={left(value)}
                x2={left(value)}
                y1={pavementTop + DEPTH}
                y2={pavementTop + DEPTH + 5}
                className="stroke-gray-400 dark:stroke-gray-500"
              />
              <text
                x={left(value)}
                y={pavementTop + DEPTH + 18}
                textAnchor="middle"
                className="fill-gray-500 text-xs dark:fill-gray-400"
              >
                {label}
              </text>
            </g>
          ))}
          <text
            x={width / 2}
            y={height - 6}
            textAnchor="middle"
            className="fill-gray-500 font-sans text-xs dark:fill-gray-400"
          >
            Metres from the threshold{describeStretch(stretch)}
          </text>
        </svg>
      )}
    </div>
  );
}
