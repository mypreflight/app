import React from "react";
import { twMerge } from "tailwind-merge";
import { DebriefFact } from "~/features/debrief/components/Section/DebriefFact";
import type { FlareRow } from "~/features/debrief/model/debrief.model";
import { figure, formatAngle } from "~/features/debrief/model/mapper/debriefFigures.mapper";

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

function FlareChange({ from, to }: ChangeProps) {
  const sinkTaken = from.sinkRate === null || to.sinkRate === null ? null : from.sinkRate - to.sinkRate;
  const pitchAdded = from.pitch === null || to.pitch === null ? null : to.pitch - from.pitch;

  const isSinkComparable = sinkTaken !== null && from.sinkRate !== null && from.sinkRate > 0;

  return (
    <dl className="divide-y divide-gray-200 border-t border-gray-200 dark:divide-gray-800 dark:border-gray-800">
      <DebriefFact
        label={sinkTaken !== null && sinkTaken < 0 ? "Sink added" : "Sink taken out"}
        value={isSinkComparable ? `${figure((Math.abs(sinkTaken) / (from.sinkRate ?? 1)) * 100)}%` : "—"}
      />
      <DebriefFact
        label="Pitch added"
        value={pitchAdded === null ? "—" : `${pitchAdded < 0 ? "−" : "+"}${formatAngle(Math.abs(pitchAdded))}`}
      />
    </dl>
  );
}

export function FlareTable({ rows, at, onPick }: Props) {
  const from = rows[0];
  const to = rows[rows.length - 1];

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
                <td className={CELL}>{figure(row.sinkRate)}</td>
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
