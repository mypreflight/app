import React, { useState } from "react";
import { twMerge } from "tailwind-merge";
import { TINTED_TILE } from "~/features/flight/components/Briefing/tintedCard";
import { Section } from "~/features/flight/components/FuelAndLoadsheet/FuelPlan";
import type { ProfilePoint } from "~/features/route/model/calculation/routeFuel.calculation";
import { fixName } from "~/features/route/model/mapper/fixName.mapper";
import { formatElapsed, formatTonnesFromKilograms } from "~/features/route/model/mapper/routeFigures.mapper";
import { useElementSize } from "~/shared/hooks/useElementSize";

const FALLBACK_WIDTH = 400;
const HEIGHT = 200;
const LEFT = 34;
const RIGHT_GAP = 10;
const TOP = 8;
const BOTTOM = 174;
const TONNE = 1000;
const HOUR = 3600;
const GRID_STEP_TONNES = 10;
const MIN_TICK_GAP = 44;
const CHARACTER_WIDTH = 6.7;
const TICK_STEPS = [15 * 60, 30 * 60, HOUR, 2 * HOUR, 3 * HOUR];
const TOOLTIP_WIDTH = 176;
const SECTOR_LABEL_WIDTH = 72;
const HALO = "stroke-white dark:stroke-gray-900";

export type ChartMark = { label: string; elapsedSeconds: number };

export type ChartProjection = {
  fromSeconds: number;
  fromKg: number;
  toSeconds: number;
  toKg: number;
};

type Props = {
  points: ProfilePoint[];
  sector: [number, number] | null;
  marks: ChartMark[];
  nowSeconds?: number | null;
  projection?: ChartProjection | null;
  title?: string;
  note?: React.ReactNode;
};

type PlotProps = Required<Omit<Props, "title" | "note">>;

type PlotPoint = {
  x: number;
  y: number;
};

function path(points: PlotPoint[]): string {
  return points
    .map((point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(1)} ${point.y.toFixed(1)}`)
    .join(" ");
}

type LabelProps = {
  x: number;
  y: number;
  anchor?: "start" | "middle" | "end";
  className: string;
  children: React.ReactNode;
};

function Label({ x, y, anchor = "start", className, children }: LabelProps) {
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      paintOrder="stroke"
      strokeWidth={3}
      strokeLinejoin="round"
      className={twMerge(HALO, className)}
    >
      {children}
    </text>
  );
}

type LegendLineProps = {
  className: string;
  dashed?: string;
  children: React.ReactNode;
};

function LegendLine({ className, dashed, children }: LegendLineProps) {
  return (
    <span className="inline-flex items-center gap-1">
      <svg width="14" height="8" aria-hidden={true}>
        <path d="M0 4 H14" className={className} strokeWidth={2} strokeDasharray={dashed} />
      </svg>
      {children}
    </span>
  );
}

export function FuelProfileChart({ points, sector, marks, nowSeconds = null, projection = null, title, note }: Props) {
  const last = points.at(-1);

  if (points.length < 2 || last === undefined || last.elapsedSeconds <= 0) {
    return null;
  }

  return (
    <div className={twMerge(TINTED_TILE, "gap-1 p-3")}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <Section title={title ?? "Fuel on board"}>{null}</Section>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-gray-600 dark:text-gray-300">
          <LegendLine className="stroke-indigo-600 dark:stroke-indigo-400">EFOB</LegendLine>
          {points.some((point) => point.minimumOnBoard !== null) && (
            <LegendLine className="stroke-orange-700 dark:stroke-orange-600" dashed="4 3">
              MFOB
            </LegendLine>
          )}
          {points.some((point) => point.reportedOnBoard !== null) && (
            <span className="inline-flex items-center gap-1">
              <svg width="10" height="10" aria-hidden={true}>
                <circle cx="5" cy="5" r="4" className="fill-teal-600" />
              </svg>
              Reported
            </span>
          )}
          {projection !== null && (
            <LegendLine className="stroke-teal-600" dashed="2 3">
              Projected
            </LegendLine>
          )}
        </div>
      </div>
      <ProfilePlot points={points} sector={sector} marks={marks} nowSeconds={nowSeconds} projection={projection} />
      {note !== undefined && <p className="text-xs text-gray-600 dark:text-gray-400">{note}</p>}
    </div>
  );
}

function ProfilePlot({ points, sector, marks, nowSeconds, projection }: PlotProps) {
  const [hovered, setHovered] = useState<number | null>(null);
  const { ref, width: measured } = useElementSize<HTMLDivElement>();
  const first = points[0];
  const last = points[points.length - 1];
  const width = measured > 0 ? measured : FALLBACK_WIDTH;
  const right = width - RIGHT_GAP;
  const total = last.elapsedSeconds;
  const peak = Math.max(...points.map((point) => Math.max(point.plannedOnBoard, point.reportedOnBoard ?? 0)));
  const top = Math.ceil(peak / TONNE / GRID_STEP_TONNES) * GRID_STEP_TONNES + 5;
  const x = (seconds: number) => LEFT + (Math.min(Math.max(seconds, 0), total) / total) * (right - LEFT);
  const y = (kg: number) => TOP + (1 - kg / TONNE / top) * (BOTTOM - TOP);
  const planned = points.map((point) => ({ x: x(point.elapsedSeconds), y: y(point.plannedOnBoard) }));
  const minimum = points.flatMap((point) =>
    point.minimumOnBoard === null ? [] : [{ x: x(point.elapsedSeconds), y: y(point.minimumOnBoard) }],
  );
  const reported = points.flatMap((point) =>
    point.reportedOnBoard === null ? [] : [{ x: x(point.elapsedSeconds), y: y(point.reportedOnBoard) }],
  );
  const gridTonnes = Array.from({ length: Math.floor(top / GRID_STEP_TONNES) + 1 }, (_, i) => i * GRID_STEP_TONNES);
  const tickStep =
    TICK_STEPS.find((step) => total / step >= 2 && ((right - LEFT) * step) / total >= MIN_TICK_GAP) ??
    TICK_STEPS[TICK_STEPS.length - 1];
  const ticks = Array.from({ length: Math.floor(total / tickStep) + 1 }, (_, i) => i * tickStep);
  const end = { x: x(total), y: y(last.plannedOnBoard) };
  const endText = `${formatTonnesFromKilograms(last.plannedOnBoard)}t at ${fixName(last.ident)}`;
  const endLabelStart = ((end.x - endText.length * CHARACTER_WIDTH - LEFT) / (right - LEFT)) * total;
  const underLabel = points.filter((point, index) => {
    const next = points[index + 1];

    return point.elapsedSeconds >= endLabelStart || (next !== undefined && next.elapsedSeconds > endLabelStart);
  });
  const highestUnderLabel = Math.max(
    ...underLabel.map((point) => Math.max(point.plannedOnBoard, point.reportedOnBoard ?? 0)),
    projection?.fromKg ?? 0,
  );
  const endLabelY = end.y + 18 < BOTTOM - 4 ? end.y + 18 : Math.max(TOP + 40, y(highestUnderLabel) - 8);
  const nowX = nowSeconds === null ? null : x(nowSeconds);
  const nowOnRight = nowX !== null && nowX > right - 40;
  const sectorLabelAtEnd =
    sector !== null && nowX !== null && nowX >= x(sector[0]) && nowX <= x(sector[0]) + SECTOR_LABEL_WIDTH;
  const active = hovered === null ? null : points[hovered];
  const activeX = active === null ? 0 : x(active.elapsedSeconds);

  const choose = (event: React.PointerEvent<SVGSVGElement>) => {
    const at = event.clientX - event.currentTarget.getBoundingClientRect().left;
    let nearest = 0;
    points.forEach((point, index) => {
      if (Math.abs(x(point.elapsedSeconds) - at) < Math.abs(x(points[nearest].elapsedSeconds) - at)) {
        nearest = index;
      }
    });
    setHovered(nearest);
  };

  const summary = `Planned fuel on board falls from ${formatTonnesFromKilograms(first.plannedOnBoard)} tonnes to ${formatTonnesFromKilograms(last.plannedOnBoard)} tonnes at ${fixName(last.ident)}.`;

  return (
    <div ref={ref} className="relative">
      <svg
        width={width}
        height={HEIGHT}
        viewBox={`0 0 ${width} ${HEIGHT}`}
        className="block touch-none select-none font-mono text-[11px]"
        role="img"
        aria-label={summary}
        onPointerMove={choose}
        onPointerDown={choose}
        onPointerLeave={() => setHovered(null)}
      >
        {sector !== null && (
          <rect
            x={x(sector[0])}
            y={TOP}
            width={Math.max(0, x(sector[1]) - x(sector[0]))}
            height={BOTTOM - TOP}
            className="fill-sky-100 dark:fill-sky-950/70"
          />
        )}
        {nowX !== null && (
          <rect
            x={LEFT}
            y={TOP}
            width={Math.max(0, nowX - LEFT)}
            height={BOTTOM - TOP}
            className="fill-gray-200/50 dark:fill-gray-800/50"
          />
        )}
        {gridTonnes.map((tonnes) => (
          <g key={tonnes}>
            <path d={`M${LEFT} ${y(tonnes * TONNE)} H${right}`} className="stroke-gray-200 dark:stroke-gray-800" />
            <text x={LEFT - 6} y={y(tonnes * TONNE) + 4} textAnchor="end" className="fill-gray-500 dark:fill-gray-400">
              {tonnes}t
            </text>
          </g>
        ))}
        {ticks.map((tick) => (
          <text key={tick} x={x(tick)} y={HEIGHT - 8} textAnchor="middle" className="fill-gray-500 dark:fill-gray-400">
            {tickStep < HOUR ? formatElapsed(tick) : `${tick / HOUR}h`}
          </text>
        ))}
        {marks.map((mark) => (
          <path
            key={`${mark.label}-${mark.elapsedSeconds}`}
            d={`M${x(mark.elapsedSeconds)} ${TOP + 16} V${BOTTOM}`}
            className="stroke-gray-400 dark:stroke-gray-600"
            strokeDasharray="2 2"
          />
        ))}
        {nowX !== null && <path d={`M${nowX} ${TOP} V${BOTTOM}`} className="stroke-gray-900 dark:stroke-white" />}
        {minimum.length > 1 && (
          <path
            d={path(minimum)}
            fill="none"
            strokeWidth={2}
            strokeDasharray="4 3"
            className="stroke-orange-700 dark:stroke-orange-600"
          />
        )}
        <path
          d={path(planned)}
          fill="none"
          strokeWidth={2}
          strokeLinejoin="round"
          className="stroke-indigo-600 dark:stroke-indigo-400"
        />
        {projection !== null && (
          <path
            d={`M${x(projection.fromSeconds)} ${y(projection.fromKg)} L${x(projection.toSeconds)} ${y(projection.toKg)}`}
            fill="none"
            strokeWidth={2}
            strokeDasharray="2 3"
            className="stroke-teal-600"
          />
        )}
        {reported.map((point) => (
          <circle
            key={`${point.x}-${point.y}`}
            cx={point.x}
            cy={point.y}
            r={4}
            strokeWidth={2}
            className="fill-teal-600 stroke-white dark:stroke-gray-900"
          />
        ))}
        {projection !== null && (
          <circle
            cx={x(projection.toSeconds)}
            cy={y(projection.toKg)}
            r={4}
            strokeWidth={2}
            className="fill-white stroke-teal-600 dark:fill-gray-900"
          />
        )}
        <circle
          cx={end.x}
          cy={end.y}
          r={4}
          strokeWidth={2}
          className="fill-indigo-600 stroke-white dark:fill-indigo-400 dark:stroke-gray-900"
        />
        {sector !== null && (
          <Label
            x={sectorLabelAtEnd ? x(sector[1]) - 4 : x(sector[0]) + 4}
            y={BOTTOM - 6}
            anchor={sectorLabelAtEnd ? "end" : "start"}
            className="fill-sky-800 font-sans font-semibold dark:fill-sky-300"
          >
            ETP sector
          </Label>
        )}
        {marks.map((mark) => (
          <Label
            key={`${mark.label}-${mark.elapsedSeconds}`}
            x={x(mark.elapsedSeconds)}
            y={TOP + 11}
            anchor="middle"
            className="fill-gray-600 font-semibold dark:fill-gray-300"
          >
            {mark.label}
          </Label>
        ))}
        {nowX !== null && (
          <Label
            x={nowOnRight ? nowX - 4 : nowX + 4}
            y={TOP + 28}
            anchor={nowOnRight ? "end" : "start"}
            className="fill-gray-900 font-sans font-semibold dark:fill-white"
          >
            Now
          </Label>
        )}
        <Label x={end.x - 2} y={endLabelY} anchor="end" className="fill-gray-900 font-semibold dark:fill-white">
          {endText}
        </Label>
        {active !== null && (
          <g pointerEvents="none">
            <path d={`M${activeX} ${TOP} V${BOTTOM}`} className="stroke-gray-500 dark:stroke-gray-400" />
            <circle
              cx={activeX}
              cy={y(active.plannedOnBoard)}
              r={4}
              strokeWidth={2}
              className="fill-indigo-600 stroke-white dark:fill-indigo-400 dark:stroke-gray-900"
            />
            {active.minimumOnBoard !== null && (
              <circle
                cx={activeX}
                cy={y(active.minimumOnBoard)}
                r={4}
                strokeWidth={2}
                className="fill-orange-700 stroke-white dark:fill-orange-600 dark:stroke-gray-900"
              />
            )}
          </g>
        )}
      </svg>
      {active !== null && (
        <div
          className="pointer-events-none absolute top-0 z-10 w-44 rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs shadow-md dark:border-gray-700 dark:bg-gray-900"
          style={{ left: Math.min(Math.max(activeX - TOOLTIP_WIDTH / 2, 0), width - TOOLTIP_WIDTH) }}
        >
          <p className="font-mono font-bold text-gray-900 dark:text-white">
            {fixName(active.ident)}{" "}
            <span className="font-normal text-gray-500 dark:text-gray-400">
              +{formatElapsed(active.elapsedSeconds)}
            </span>
          </p>
          <p className="text-gray-600 dark:text-gray-300">
            EFOB{" "}
            <span className="font-mono font-semibold text-gray-900 dark:text-white">
              {formatTonnesFromKilograms(active.plannedOnBoard)}t
            </span>
            {active.minimumOnBoard !== null && (
              <>
                {" · "}MFOB{" "}
                <span className="font-mono font-semibold text-gray-900 dark:text-white">
                  {formatTonnesFromKilograms(active.minimumOnBoard)}t
                </span>
              </>
            )}
          </p>
          {active.reportedOnBoard !== null && (
            <p className="text-gray-600 dark:text-gray-300">
              Reported{" "}
              <span className="font-mono font-semibold text-gray-900 dark:text-white">
                {formatTonnesFromKilograms(active.reportedOnBoard)}t
              </span>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
