import React, { useId } from "react";
import { twMerge } from "tailwind-merge";
import { AircraftAbove } from "~/features/debrief/components/Instrument/AircraftAbove";
import { usePlotGestures } from "~/features/debrief/hooks/usePlotGestures";
import { nearestPoint } from "~/features/debrief/model/calculation/moment.calculation";
import { isWithinDomain, viewedDomain } from "~/features/debrief/model/calculation/zoom.calculation";
import type { RunwayFrame, RunwaySpan, SpeedMark, TracePoint } from "~/features/debrief/model/debrief.model";
import type { PlotZoom } from "~/features/debrief/model/plot.model";
import { useElementSize } from "~/shared/hooks/useElementSize";

const TOP = 20;
const DEPTH = 18;
const VERGE = 6;
const SPANS_HEIGHT = 22;
const MARGIN = 14;
const HEIGHT = TOP + VERGE * 2 + DEPTH + SPANS_HEIGHT;
const PAVEMENT_TOP = TOP + VERGE;
const CENTRE = PAVEMENT_TOP + DEPTH / 2;
const SPAN_TOP = PAVEMENT_TOP + DEPTH + VERGE + 5;
const CHARACTER_WIDTH = 7.3;
const TOUCHDOWN_ZONE_M = 900;
const AIMING_POINT_M = 311;
const AIMING_POINT_LENGTH_M = 45;
const AIMING_POINT_LEAST_M = 1200;
const THRESHOLD_BARS = 6;
const THRESHOLD_BAR_M = 36;
const NUMBER_M = 80;
const DASH_M = 60;
const LABEL_WIDTH = 46;

type Props = {
  frame: RunwayFrame;
  points: TracePoint[];
  keyPoint: TracePoint;
  keyLabel: string;
  spans: RunwaySpan[];
  speedMarks?: SpeedMark[];
  exit?: TracePoint | null;
  showsTouchdownZone: boolean;
  at: number;
  zoom: PlotZoom;
};

type PlacedSpan = RunwaySpan & {
  start: number;
  end: number;
  middle: number;
};

type ThresholdProps = {
  designator: string;
  start: number;
  pixelsPerMetre: number;
  isFar: boolean;
};

function linePath(points: [number, number][]): string {
  return points.map(([left, top], index) => `${index === 0 ? "M" : "L"}${left.toFixed(1)} ${top.toFixed(1)}`).join("");
}

function placeSpans(spans: RunwaySpan[], left: (along: number) => number, width: number): PlacedSpan[] {
  let taken = 0;

  return spans
    .map((span) => ({
      ...span,
      start: Math.max(MARGIN, left(span.from)),
      end: Math.min(width - MARGIN, left(span.to)),
    }))
    .filter(({ start, end }) => end - start > 2)
    .map((span) => {
      const half = (span.label.length * CHARACTER_WIDTH) / 2;
      const middle = Math.min(width - half, Math.max(taken + half, (span.start + span.end) / 2));
      taken = middle + half + 8;

      return { ...span, middle };
    });
}

function ThresholdMarkings({ designator, start, pixelsPerMetre, isFar }: ThresholdProps) {
  const direction = isFar ? -1 : 1;
  const barLength = Math.max(4, (THRESHOLD_BAR_M - 6) * pixelsPerMetre);
  const barsAt = start + direction * Math.max(1.5, 6 * pixelsPerMetre);
  const numberAt = start + direction * Math.max(barLength + 11, NUMBER_M * pixelsPerMetre);

  return (
    <g className="fill-white">
      {Array.from({ length: THRESHOLD_BARS }, (_, index) => index).map((index) => (
        <rect
          key={index}
          x={isFar ? barsAt - barLength : barsAt}
          y={PAVEMENT_TOP + 2.5 + index * ((DEPTH - 5) / THRESHOLD_BARS) + 0.4}
          width={barLength}
          height={1.3}
        />
      ))}
      <text
        transform={`translate(${numberAt} ${CENTRE}) rotate(${isFar ? -90 : 90})`}
        dy="0.35em"
        textAnchor="middle"
        className="font-sans text-[8px] font-bold"
      >
        {designator}
      </text>
    </g>
  );
}

export function RunwayTrack({
  frame,
  points,
  keyPoint,
  keyLabel,
  spans,
  speedMarks = [],
  exit = null,
  showsTouchdownZone,
  at,
  zoom,
}: Props) {
  const { ref, width } = useElementSize<HTMLDivElement>();
  const clipId = `runway-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const gestures = usePlotGestures({ ref, left: MARGIN, width: Math.max(1, width - 2 * MARGIN), zoom });
  const { pavementStart, pavementEnd, runway, opposite } = frame;

  if (runway === null) {
    return null;
  }

  const [from, to] = viewedDomain([pavementStart, pavementEnd], zoom.view);
  const pixelsPerMetre = (width - 2 * MARGIN) / (to - from);
  const left = (along: number) => MARGIN + (along - from) * pixelsPerMetre;
  const isWithin = (along: number) => isWithinDomain([from, to], along);
  const top = (right: number) => CENTRE + (right / frame.width) * DEPTH;
  const current = at < points[0].at || at > points[points.length - 1].at ? null : nearestPoint(points, at);
  const dashes = Math.floor((pavementEnd - pavementStart) / (DASH_M * 2));
  const track = linePath(points.map(({ along, right }) => [left(along), top(right)]));
  const placed = placeSpans(spans, left, width);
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
          height={HEIGHT}
          role="img"
          aria-label={`Runway ${runway.designator} from above, with the path over it: ${spans.map(({ label }) => label).join(", ")}`}
          className="block font-mono"
        >
          <defs>
            <clipPath id={clipId}>
              <rect x={MARGIN} y={TOP} width={Math.max(0, width - 2 * MARGIN)} height={DEPTH + VERGE * 2} rx={3} />
            </clipPath>
          </defs>
          <g clipPath={`url(#${clipId})`}>
            <rect
              x={MARGIN}
              y={TOP}
              width={width}
              height={DEPTH + VERGE * 2}
              className="fill-emerald-600/25 dark:fill-emerald-700/35"
            />
            <rect
              x={left(pavementStart)}
              y={PAVEMENT_TOP}
              width={left(pavementEnd) - left(pavementStart)}
              height={DEPTH}
              className="fill-gray-600 dark:fill-gray-700"
            />
            {showsTouchdownZone && (
              <rect
                x={left(0)}
                y={PAVEMENT_TOP}
                width={left(Math.min(TOUCHDOWN_ZONE_M, pavementEnd / 3)) - left(0)}
                height={DEPTH}
                className="fill-indigo-400/40"
              />
            )}
            {[PAVEMENT_TOP + 1, PAVEMENT_TOP + DEPTH - 1].map((edge) => (
              <line
                key={edge}
                x1={left(pavementStart)}
                x2={left(pavementEnd)}
                y1={edge}
                y2={edge}
                strokeWidth={0.75}
                className="stroke-white/70"
              />
            ))}
            {pavementStart < -THRESHOLD_BAR_M && (
              <line
                x1={left(0)}
                x2={left(0)}
                y1={PAVEMENT_TOP}
                y2={PAVEMENT_TOP + DEPTH}
                strokeWidth={1.5}
                className="stroke-white"
              />
            )}
            {pavementEnd >= AIMING_POINT_LEAST_M &&
              [-1, 1].map((side) => (
                <rect
                  key={side}
                  x={left(AIMING_POINT_M)}
                  y={CENTRE + side * DEPTH * 0.25 - 1.25}
                  width={Math.max(4, AIMING_POINT_LENGTH_M * pixelsPerMetre)}
                  height={2.5}
                  className="fill-white"
                />
              ))}
            {Array.from({ length: dashes }, (_, index) => pavementStart + index * DASH_M * 2 + DASH_M / 2)
              .filter((along) => along > NUMBER_M * 2 && along < pavementEnd - NUMBER_M * 2)
              .map((along) => (
                <line
                  key={along}
                  x1={left(along)}
                  x2={left(along + DASH_M)}
                  y1={CENTRE}
                  y2={CENTRE}
                  strokeWidth={1}
                  className="stroke-white/70"
                />
              ))}
            <ThresholdMarkings
              designator={runway.designator}
              start={left(0)}
              pixelsPerMetre={pixelsPerMetre}
              isFar={false}
            />
            {opposite !== null && (
              <ThresholdMarkings
                designator={opposite.designator}
                start={left(pavementEnd)}
                pixelsPerMetre={pixelsPerMetre}
                isFar
              />
            )}
            <path d={track} fill="none" strokeWidth={4} strokeLinejoin="round" className="stroke-gray-900/50" />
            <path d={track} fill="none" strokeWidth={2} strokeLinejoin="round" className="stroke-sky-300" />
            {speedMarks.map(({ knots, point }) => (
              <circle
                key={knots}
                cx={left(point.along)}
                cy={top(point.right)}
                r={2.75}
                strokeWidth={1}
                className="fill-pink-500 stroke-white"
              />
            ))}
          </g>
          {shown.map(({ key, along, text, isStrong }) => (
            <g key={key}>
              <line
                x1={left(along)}
                x2={left(along)}
                y1={TOP - 3}
                y2={TOP + 2}
                className="stroke-gray-400 dark:stroke-gray-500"
              />
              <text
                x={Math.min(width - LABEL_WIDTH / 2, Math.max(LABEL_WIDTH / 2, left(along)))}
                y={TOP - 8}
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
              r={4}
              strokeWidth={2}
              className="fill-indigo-600 stroke-white"
            />
          )}
          {current !== null && isWithin(current.along) && (
            <g
              transform={`translate(${left(current.along)} ${Math.min(TOP + DEPTH + VERGE * 2, Math.max(TOP, top(current.right)))})`}
            >
              <AircraftAbove />
            </g>
          )}
          {placed.map(({ key, start, end, middle, label }) => (
            <g key={key}>
              <path
                d={`M${start + 1} ${SPAN_TOP - 3}V${SPAN_TOP + 3}M${start + 1} ${SPAN_TOP}H${end - 1}M${end - 1} ${SPAN_TOP - 3}V${SPAN_TOP + 3}`}
                fill="none"
                className="stroke-gray-400 dark:stroke-gray-500"
              />
              <text
                x={middle}
                y={SPAN_TOP + 14}
                textAnchor="middle"
                className="fill-gray-900 text-xs font-semibold dark:fill-gray-100"
              >
                {label}
              </text>
            </g>
          ))}
        </svg>
      )}
    </div>
  );
}
