import React, { useId } from "react";
import { twMerge } from "tailwind-merge";
import { ExitSigns } from "~/features/debrief/components/Chart/ExitSigns";
import { RunwaySurroundings } from "~/features/debrief/components/Chart/RunwaySurroundings";
import { AircraftAbove } from "~/features/debrief/components/Instrument/AircraftAbove";
import { usePlotGestures } from "~/features/debrief/hooks/usePlotGestures";
import { FEET_PER_METRE } from "~/features/debrief/model/calculation/debrief.calculation";
import { nearestPoint } from "~/features/debrief/model/calculation/moment.calculation";
import { isWithinDomain, viewedDomain } from "~/features/debrief/model/calculation/zoom.calculation";
import type {
  RunwayFrame,
  RunwayGround,
  RunwaySpan,
  SpeedMark,
  TaxiwayExit,
  TracePoint,
} from "~/features/debrief/model/debrief.model";
import type { PlotDomain, PlotZoom } from "~/features/debrief/model/plot.model";
import { useElementSize } from "~/shared/hooks/useElementSize";

const TOP = 20;
const LEAST_DEPTH = 18;
const GREATEST_DEPTH_SHARE = 0.4;
const NATURAL_GROUND = 150;
const LEAST_GROUND = 60;
const SPANS_HEIGHT = 22;
const ONE_SIDED_PLACE = 0.78;
const MARGIN = 2;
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
const HEIGHT_TIMES = 3;
const LEAST_ROOM_ABOVE = 14;
const POST_GAP = 14;
const LEAST_POST = 2;

type Props = {
  frame: RunwayFrame;
  reach: PlotDomain;
  ground: RunwayGround;
  points: TracePoint[];
  keyPoint: TracePoint;
  keyLabel: string;
  spans: RunwaySpan[];
  speedMarks?: SpeedMark[];
  exit?: TracePoint | null;
  exitTaxiway?: TaxiwayExit | null;
  showsTouchdownZone: boolean;
  at: number;
  zoom: PlotZoom;
  isFitted?: boolean;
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
  centre: number;
  depth: number;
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

function runwayPlace(exits: TaxiwayExit[]): number {
  const hasLeft = exits.some(({ side }) => side < 0);
  const hasRight = exits.some(({ side }) => side > 0);

  if (hasLeft === hasRight) {
    return 0.5;
  }

  return hasLeft ? ONE_SIDED_PLACE : 1 - ONE_SIDED_PLACE;
}

function metresUp({ height, moment }: TracePoint): number {
  return moment.onGround ? 0 : Math.max(0, height) / FEET_PER_METRE;
}

function postsUnder(
  points: TracePoint[],
  left: (along: number) => number,
  lift: (point: TracePoint) => number,
): TracePoint[] {
  const posts: TracePoint[] = [];

  for (const point of points) {
    const previous = posts[posts.length - 1];

    if (lift(point) >= LEAST_POST && (previous === undefined || left(point.along) - left(previous.along) >= POST_GAP)) {
      posts.push(point);
    }
  }

  return posts;
}

function ThresholdMarkings({ designator, start, pixelsPerMetre, centre, depth, isFar }: ThresholdProps) {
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
          y={centre - depth / 2 + 2.5 + (index + 0.2) * ((depth - 5) / THRESHOLD_BARS)}
          width={barLength}
          height={((depth - 5) / THRESHOLD_BARS) * 0.6}
        />
      ))}
      <text
        transform={`translate(${numberAt} ${centre}) rotate(${isFar ? -90 : 90})`}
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
  reach,
  ground,
  points,
  keyPoint,
  keyLabel,
  spans,
  speedMarks = [],
  exit = null,
  exitTaxiway = null,
  showsTouchdownZone,
  at,
  zoom,
  isFitted = false,
}: Props) {
  const { ref, width, height: room } = useElementSize<HTMLDivElement>();
  const clipId = `runway-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const gestures = usePlotGestures({ ref, left: MARGIN, width: Math.max(1, width - 2 * MARGIN), zoom });
  const { pavementStart, pavementEnd, runway, opposite } = frame;

  if (runway === null) {
    return null;
  }

  const [from, to] = viewedDomain(reach, zoom.view);
  const pixelsPerMetre = (width - 2 * MARGIN) / (to - from);
  const left = (along: number) => MARGIN + (along - from) * pixelsPerMetre;
  const isWithin = (along: number) => isWithinDomain([from, to], along);
  const groundHeight = isFitted ? Math.max(LEAST_GROUND, room - TOP - SPANS_HEIGHT) : NATURAL_GROUND;
  const depth = Math.max(LEAST_DEPTH, Math.min(groundHeight * GREATEST_DEPTH_SHARE, frame.width * pixelsPerMetre));
  const centre = TOP + groundHeight * runwayPlace(ground.exits);
  const pavementTop = centre - depth / 2;
  const spanTop = TOP + groundHeight + 5;
  const height = TOP + groundHeight + SPANS_HEIGHT;
  const top = (right: number) => {
    const beyond = Math.abs(right) - frame.width / 2;

    return beyond <= 0
      ? centre + (right / frame.width) * depth
      : centre + Math.sign(right) * (depth / 2 + beyond * pixelsPerMetre);
  };
  const current = at < points[0].at || at > points[points.length - 1].at ? null : nearestPoint(points, at);
  const dashes = Math.floor((pavementEnd - pavementStart) / (DASH_M * 2));
  const tallest = Math.max(1, ...points.filter(({ along }) => isWithin(along)).map(metresUp));
  const pixelsPerMetreUp = Math.min(HEIGHT_TIMES * pixelsPerMetre, (pavementTop - TOP - LEAST_ROOM_ABOVE) / tallest);
  const lifted = (point: TracePoint) => top(point.right) - metresUp(point) * pixelsPerMetreUp;
  const overGround = points.map((point): [number, number] => [left(point.along), top(point.right)]);
  const inTheAir = points.map((point): [number, number] => [left(point.along), lifted(point)]);
  const shadow = linePath(overGround);
  const track = linePath(inTheAir);
  const curtain = `${linePath([...inTheAir, ...[...overGround].reverse()])}Z`;
  const posts = postsUnder(points, left, (point) => top(point.right) - lifted(point));
  const placed = placeSpans(spans, left, width);
  const labels = [
    { key: "key", along: keyPoint.along, text: keyLabel, isStrong: true },
    ...speedMarks.map(({ knots, point }) => ({
      key: `${knots}`,
      along: point.along,
      text: `${knots} kt`,
      isStrong: false,
    })),
    ...(exit === null || exitTaxiway !== null
      ? []
      : [{ key: "exit", along: exit.along, text: "Exit", isStrong: false }]),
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
        "runway-ground touch-pan-y select-none",
        isFitted && "h-full overflow-hidden",
        zoom.view !== null && "cursor-grab",
        gestures.isDragging && "cursor-grabbing",
      )}
    >
      {width > 0 && (
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={`Runway ${runway.designator} from above, with the path over it: ${spans.map(({ label }) => label).join(", ")}`}
          className="block font-mono"
        >
          <defs>
            <clipPath id={clipId}>
              <rect x={MARGIN} y={TOP} width={Math.max(0, width - 2 * MARGIN)} height={groundHeight} rx={8} />
            </clipPath>
          </defs>
          <g clipPath={`url(#${clipId})`}>
            <rect x={MARGIN} y={TOP} width={width} height={groundHeight} className="fill-(--chart-ground)" />
            <RunwaySurroundings
              ground={ground}
              used={exitTaxiway}
              pixelsPerMetre={pixelsPerMetre}
              left={left}
              top={top}
            />
            <rect
              x={left(pavementStart)}
              y={pavementTop}
              width={left(pavementEnd) - left(pavementStart)}
              height={depth}
              className="fill-gray-600 dark:fill-gray-700"
            />
            {showsTouchdownZone && (
              <rect
                x={left(0)}
                y={pavementTop}
                width={left(Math.min(TOUCHDOWN_ZONE_M, pavementEnd / 3)) - left(0)}
                height={depth}
                className="fill-indigo-400/40"
              />
            )}
            {[pavementTop + 1, pavementTop + depth - 1].map((edge) => (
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
                y1={pavementTop}
                y2={pavementTop + depth}
                strokeWidth={1.5}
                className="stroke-white"
              />
            )}
            {pavementEnd >= AIMING_POINT_LEAST_M &&
              [-1, 1].map((side) => (
                <rect
                  key={side}
                  x={left(AIMING_POINT_M)}
                  y={centre + side * depth * 0.25 - 1.25}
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
                  y1={centre}
                  y2={centre}
                  strokeWidth={1}
                  className="stroke-white/70"
                />
              ))}
            <ThresholdMarkings
              designator={runway.designator}
              start={left(0)}
              pixelsPerMetre={pixelsPerMetre}
              centre={centre}
              depth={depth}
              isFar={false}
            />
            {opposite !== null && (
              <ThresholdMarkings
                designator={opposite.designator}
                start={left(pavementEnd)}
                pixelsPerMetre={pixelsPerMetre}
                centre={centre}
                depth={depth}
                isFar
              />
            )}
            <g className="debrief-sweep">
              <rect x={MARGIN} y={TOP} width={Math.max(0, width - 2 * MARGIN)} height={groundHeight} fill="none" />
              <path
                d={shadow}
                fill="none"
                strokeWidth={4}
                strokeLinejoin="round"
                className="stroke-gray-900/45 dark:stroke-black/60"
              />
              <path d={curtain} className="fill-sky-500/20 dark:fill-sky-300/20" />
              {posts.map((point) => (
                <line
                  key={point.at}
                  x1={left(point.along)}
                  x2={left(point.along)}
                  y1={lifted(point)}
                  y2={top(point.right)}
                  strokeWidth={0.75}
                  className="stroke-sky-600/50 dark:stroke-sky-300/40"
                />
              ))}
              <path d={track} fill="none" strokeWidth={3.5} strokeLinejoin="round" className="stroke-sky-800" />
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
            <g className="debrief-settle">
              <ExitSigns
                ground={ground}
                frame={frame}
                used={exitTaxiway}
                left={left}
                top={top}
                pixelsPerMetre={pixelsPerMetre}
                width={width}
              />
            </g>
          </g>
          <g className="debrief-settle">
            {shown.map(({ key, along, text, isStrong }) => (
              <g key={key}>
                <line
                  x1={left(along)}
                  x2={left(along)}
                  y1={TOP - 3}
                  y2={pavementTop}
                  strokeWidth={isStrong ? 1.5 : 1}
                  className={
                    isStrong ? "stroke-gray-700 dark:stroke-gray-200" : "stroke-gray-500/60 dark:stroke-gray-400/60"
                  }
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
              <>
                <g clipPath={`url(#${clipId})`}>
                  {top(current.right) - lifted(current) >= LEAST_POST && (
                    <g transform={`translate(${left(current.along)} ${top(current.right)})`}>
                      <AircraftAbove isShadow />
                    </g>
                  )}
                </g>
                <g
                  transform={`translate(${left(current.along)} ${Math.min(TOP + groundHeight, Math.max(TOP, lifted(current)))})`}
                >
                  <AircraftAbove />
                </g>
              </>
            )}
            {placed.map(({ key, start, end, middle, label }) => (
              <g key={key}>
                <path
                  d={`M${start + 1} ${pavementTop + depth}V${spanTop}M${end - 1} ${pavementTop + depth}V${spanTop}`}
                  strokeDasharray="2 3"
                  className="stroke-gray-500/60 dark:stroke-gray-400/60"
                />
                <path
                  d={`M${start + 1} ${spanTop - 3}V${spanTop + 3}M${start + 1} ${spanTop}H${end - 1}M${end - 1} ${spanTop - 3}V${spanTop + 3}`}
                  fill="none"
                  className="stroke-gray-400 dark:stroke-gray-500"
                />
                <text
                  x={middle}
                  y={spanTop + 14}
                  textAnchor="middle"
                  className="fill-gray-900 text-xs font-semibold dark:fill-gray-100"
                >
                  {label}
                </text>
              </g>
            ))}
          </g>
        </svg>
      )}
    </div>
  );
}
