import React from "react";
import { twMerge } from "tailwind-merge";
import { PLOT_TONES } from "~/features/debrief/components/Chart/plotTone";
import type { FlareRow } from "~/features/debrief/model/debrief.model";
import { figure, formatAngle } from "~/features/debrief/model/mapper/debriefFigures.mapper";
import { PlotTone } from "~/features/debrief/model/plot.model";
import { TINTED_FIGURE } from "~/shared/ui/Layout/tintedCardLayout";

const HEAD = "text-right font-normal text-gray-500 dark:text-gray-400";
const CELL = "text-right";

type Props = {
  rows: FlareRow[];
  at: number;
  onPick: (at: number) => void;
};

type ChangeProps = {
  from: FlareRow;
  to: FlareRow;
};

type StatProps = {
  label: string;
  value: string;
  swatch: string;
};

function FlareStat({ label, value, swatch }: StatProps) {
  return (
    <div className="min-w-0">
      <dt className="flex items-center gap-1 text-xs/4 text-gray-600 dark:text-gray-300">
        <span className={twMerge("size-2 shrink-0 rounded-xs", swatch)} />
        <span className="truncate">{label}</span>
      </dt>
      <dd className={twMerge(TINTED_FIGURE, "text-lg/5")}>{value}</dd>
    </div>
  );
}

function FlareChange({ from, to }: ChangeProps) {
  const sinkTaken = from.sinkRate === null || to.sinkRate === null ? null : from.sinkRate - to.sinkRate;
  const pitchAdded = from.pitch === null || to.pitch === null ? null : to.pitch - from.pitch;

  const isSinkComparable = sinkTaken !== null && from.sinkRate !== null && from.sinkRate > 0;

  return (
    <dl className="grid grid-cols-2 gap-2 border-t border-gray-200 pt-1 dark:border-gray-800">
      <FlareStat
        label={sinkTaken !== null && sinkTaken < 0 ? "Sink added" : "Sink cut"}
        value={isSinkComparable ? `${figure((Math.abs(sinkTaken) / (from.sinkRate ?? 1)) * 100)}%` : "—"}
        swatch={PLOT_TONES[PlotTone.Vertical].swatch}
      />
      <FlareStat
        label="Pitch"
        value={pitchAdded === null ? "—" : `${pitchAdded < 0 ? "−" : "+"}${formatAngle(Math.abs(pitchAdded))}`}
        swatch={PLOT_TONES[PlotTone.Attitude].swatch}
      />
    </dl>
  );
}

export function FlareTable({ rows, at, onPick }: Props) {
  const from = rows[0];
  const to = rows[rows.length - 1];
  const steepest = Math.max(1, ...rows.map(({ sinkRate }) => sinkRate ?? 0));

  return (
    <div className="flex h-full flex-col justify-between gap-1">
      <div className="min-h-0 flex-1">
        <table className="w-full @min-[60rem]:h-full font-mono text-xs tabular-nums text-gray-900 dark:text-gray-100">
          <caption className="sr-only">The last {from.height} feet</caption>
          <thead className="font-sans">
            <tr>
              <th scope="col" className={twMerge(HEAD, "text-left")}>
                Height
              </th>
              <th scope="col" className={HEAD}>
                fpm
              </th>
              <th scope="col" className={HEAD}>
                Pitch
              </th>
              <th scope="col" className={HEAD}>
                kt
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.height}
                className={twMerge(
                  "border-t border-gray-200 dark:border-gray-800",
                  row.at === at && "bg-indigo-50 dark:bg-indigo-500/15",
                )}
              >
                <th scope="row" className="text-left font-normal">
                  <button
                    type="button"
                    onClick={() => onPick(row.at)}
                    className="w-full cursor-pointer rounded py-0.5 text-left font-semibold hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 pointer-coarse:min-h-11 @min-[60rem]:min-h-0 dark:hover:text-indigo-300"
                  >
                    {row.height} ft
                  </button>
                </th>
                <td className={twMerge(CELL, "relative ps-2")}>
                  <span
                    aria-hidden={true}
                    style={{ width: `${(Math.max(0, row.sinkRate ?? 0) / steepest) * 100}%` }}
                    className="absolute inset-y-0.5 end-0 rounded-s-xs bg-indigo-500/20 dark:bg-indigo-500/35"
                  />
                  <span className="relative">{figure(row.sinkRate)}</span>
                </td>
                <td className={CELL}>{formatAngle(row.pitch)}</td>
                <td className={CELL}>{figure(row.indicatedAirspeed)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {from !== to && <FlareChange from={from} to={to} />}
    </div>
  );
}
