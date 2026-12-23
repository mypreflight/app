import React from "react";
import { PLOT_TONES } from "~/features/debrief/components/Chart/plotTone";
import { AIRCRAFT_LENGTH, AircraftSide, MAIN_WHEELS } from "~/features/debrief/components/Instrument/AircraftSide";
import { FEET_PER_METRE } from "~/features/debrief/model/calculation/debrief.calculation";
import { nearestPoint } from "~/features/debrief/model/calculation/moment.calculation";
import type { TracePoint } from "~/features/debrief/model/debrief.model";
import {
  formatAngle,
  formatFeet,
  formatKnots,
  formatMoment,
} from "~/features/debrief/model/mapper/debriefFigures.mapper";
import { PlotTone } from "~/features/debrief/model/plot.model";
import { useElementSize } from "~/shared/hooks/useElementSize";

const GROUND = 14;
const HEADLINE_WIDTH = 150;
const HEADLINE_HEIGHT = 72;
const LABEL_ROOM = 36;
const EDGE = 24;
const LEAST_LENGTH = 60;
const GREATEST_LENGTH = 380;
const ARROW_ROOM = 100;
const AIRCRAFT_METRES = 65;
const AIRCRAFT_UNITS_HIGH = 74;
const TAIL_UNITS_HIGH = 56;
const TAIL_UNITS_BEHIND = 80;
const LIGHT_GAP_M = 30;
const PIXELS_PER_KNOT = 0.12;
const GREATEST_ARROW = 26;
const LEAST_SHOWN_FEET = 3;
const LEVEL_KNOTS = 1;
const LABEL =
  "fill-gray-900 stroke-sky-100 font-mono text-xs font-semibold [paint-order:stroke] dark:fill-gray-100 dark:stroke-slate-800";

type Props = {
  points: TracePoint[];
  keyPoint: TracePoint;
  keyLabel: string;
  keyPitch?: number | null;
  at: number;
};

function lengthWithin(width: number, height: number): number {
  return Math.min(width, (height / AIRCRAFT_UNITS_HIGH) * AIRCRAFT_LENGTH, GREATEST_LENGTH);
}

export function FlightScene({ points, keyPoint, keyLabel, keyPitch = keyPoint.moment.pitch, at }: Props) {
  const { ref, width, height } = useElementSize<HTMLDivElement>();
  const isKey = at === keyPoint.at;
  const point = isKey ? keyPoint : nearestPoint(points, at);
  const { groundSpeed, gearDown } = point.moment;
  const pitch = isKey ? keyPitch : point.moment.pitch;
  const ground = height - GROUND;
  const beside = lengthWithin(width - ARROW_ROOM - HEADLINE_WIDTH, ground - 8);
  const under = lengthWithin(width - ARROW_ROOM - EDGE, ground - HEADLINE_HEIGHT);
  const isUnderHeadline = under > beside;
  const length = Math.max(LEAST_LENGTH, beside, under);
  const scale = length / AIRCRAFT_LENGTH;
  const pixelsPerMetre = length / AIRCRAFT_METRES;
  const angle = pitch ?? 0;
  const slope = Math.sin((angle * Math.PI) / 180);
  const climbs = Math.max(0, slope) * (length * 0.56 + 30);
  const tail = (TAIL_UNITS_HIGH - slope * TAIL_UNITS_BEHIND) * scale + (isUnderHeadline ? HEADLINE_HEIGHT : 0);
  const ceiling = Math.max(AIRCRAFT_UNITS_HIGH * scale, MAIN_WHEELS[1] * scale + climbs + LABEL_ROOM, tail);
  const most = Math.max(0, ground - ceiling);
  const lift = Math.min(most, (Math.max(0, point.height) / FEET_PER_METRE) * pixelsPerMetre);
  const nose = width - ARROW_ROOM;
  const wheels = nose - (AIRCRAFT_LENGTH - MAIN_WHEELS[0]) * scale;
  const axis = ground - lift - MAIN_WHEELS[1] * scale;
  const gap = LIGHT_GAP_M * pixelsPerMetre;
  const drift = (((point.along % LIGHT_GAP_M) + LIGHT_GAP_M) % LIGHT_GAP_M) * pixelsPerMetre;
  const reach = nose + 20;
  const end = reach + 8 + Math.min(GREATEST_ARROW, (groundSpeed ?? 0) * PIXELS_PER_KNOT);
  const rise = Math.tan((angle * Math.PI) / 180) * (reach - wheels);
  const moment = `${formatMoment(point.at - keyPoint.at)}, ${point.height > LEAST_SHOWN_FEET ? formatFeet(point.height) : "on the ground"}`;

  return (
    <div ref={ref} className="h-full">
      {width > 0 && height > GROUND * 2 && (
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={`The aircraft from the side at ${isKey ? keyLabel.toLowerCase() : moment}: pitch ${formatAngle(pitch)}, ${formatKnots(groundSpeed)} over the ground`}
          className="block"
        >
          <rect width={width} height={height} className="fill-sky-100 dark:fill-slate-800" />
          <path
            d={`M0 ${ground}V${ground - 7}L${width * 0.12} ${ground - 11}L${width * 0.27} ${ground - 6}L${width * 0.44} ${ground - 10}L${width * 0.63} ${ground - 5}L${width * 0.82} ${ground - 10}L${width} ${ground - 6}V${ground}Z`}
            className="fill-emerald-700/25 dark:fill-emerald-700/35"
          />
          <rect y={ground} width={width} height={GROUND} className="fill-gray-600 dark:fill-gray-700" />
          <line x2={width} y1={ground + 0.5} y2={ground + 0.5} className="stroke-white/60" />
          {Array.from({ length: Math.ceil(width / gap) + 1 }, (_, index) => index).map((index) => (
            <rect
              key={index}
              x={index * gap - drift}
              y={ground + 7}
              width={gap * 0.5}
              height={1.75}
              className="fill-white/80"
            />
          ))}
          <ellipse
            cx={wheels}
            cy={ground + 2}
            rx={length * 0.42}
            ry={2}
            className="fill-gray-900"
            opacity={0.5 * (1 - lift / Math.max(1, most * 1.2))}
          />
          {point.height > LEAST_SHOWN_FEET && lift > 6 && (
            <path
              d={`M${wheels} ${ground}V${ground - lift}`}
              strokeWidth={1.5}
              strokeDasharray={lift === most ? "3 3" : undefined}
              className={PLOT_TONES[PlotTone.Vertical].stroke}
            />
          )}
          <line
            x1={wheels}
            x2={reach}
            y1={axis}
            y2={axis}
            strokeDasharray="4 3"
            className="stroke-gray-500 dark:stroke-gray-400"
          />
          <line
            x1={wheels}
            x2={reach}
            y1={axis}
            y2={axis - rise}
            strokeWidth={2}
            className={PLOT_TONES[PlotTone.Attitude].stroke}
          />
          <g
            transform={`translate(${wheels} ${ground - lift}) rotate(${-angle}) scale(${scale}) translate(${-MAIN_WHEELS[0]} ${-MAIN_WHEELS[1]})`}
          >
            <AircraftSide isGearDown={gearDown !== false} />
          </g>
          {pitch !== null && (
            <text x={reach + 4} y={axis - Math.max(rise, 8) - 4} strokeWidth={3} className={LABEL}>
              {formatAngle(pitch)}
            </text>
          )}
          {groundSpeed !== null && groundSpeed > LEVEL_KNOTS && (
            <g>
              <line
                x1={reach}
                x2={end - 6}
                y1={axis}
                y2={axis}
                strokeWidth={2.5}
                className={PLOT_TONES[PlotTone.Speed].stroke}
              />
              <path
                d={`M${end} ${axis}L${end - 8} ${axis - 4}V${axis + 4}Z`}
                className={PLOT_TONES[PlotTone.Speed].fill}
              />
              <text x={end + 4} y={axis + 4} strokeWidth={3} className={LABEL}>
                {formatKnots(groundSpeed)}
              </text>
            </g>
          )}
          {!isKey && (
            <text x={width - 10} y={17} textAnchor="end" strokeWidth={3} className={LABEL}>
              {moment}
            </text>
          )}
        </svg>
      )}
    </div>
  );
}
