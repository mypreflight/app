import React from "react";
import { twMerge } from "tailwind-merge";
import { DebriefFigure } from "~/features/debrief/components/Section/DebriefFigure";
import type { FlareRow } from "~/features/debrief/model/debrief.model";
import { figure, formatAngle } from "~/features/debrief/model/mapper/debriefFigures.mapper";

const HEAD = "pb-2 text-xs font-normal text-gray-500 dark:text-gray-400";
const CELL = "py-2 text-right";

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

  return (
    <dl className="grid grid-cols-2 gap-x-4">
      <DebriefFigure
        label={`Sink from ${from.height} ft`}
        value={sinkTaken === null ? "—" : `${sinkTaken < 0 ? "+" : "−"}${figure(Math.abs(sinkTaken))}`}
        unit={sinkTaken === null ? undefined : "fpm"}
        note={
          sinkTaken === null || from.sinkRate === null || from.sinkRate <= 0 || sinkTaken < 0
            ? undefined
            : `${figure((sinkTaken / from.sinkRate) * 100)}% taken out`
        }
      />
      <DebriefFigure
        label={`Pitch from ${from.height} ft`}
        value={pitchAdded === null ? "—" : `${pitchAdded < 0 ? "−" : "+"}${formatAngle(Math.abs(pitchAdded))}`}
      />
    </dl>
  );
}

export function FlareTable({ rows, at, onPick }: Props) {
  const from = rows[0];
  const to = rows[rows.length - 1];

  return (
    <div className="flex flex-col gap-4">
      {from !== to && <FlareChange from={from} to={to} />}
      <table className="w-full font-mono text-sm tabular-nums text-gray-900 dark:text-gray-100">
        <caption className="sr-only">The last {from.height} feet</caption>
        <thead className="font-sans">
          <tr>
            <th scope="col" className={twMerge(HEAD, "text-left")}>
              Height
            </th>
            <th scope="col" className={twMerge(HEAD, "text-right")}>
              Sink rate
            </th>
            <th scope="col" className={twMerge(HEAD, "text-right")}>
              Pitch
            </th>
            <th scope="col" className={twMerge(HEAD, "text-right")}>
              Speed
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
                  className="w-full cursor-pointer rounded py-2 text-left font-semibold hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 pointer-coarse:min-h-11 dark:hover:text-indigo-300"
                >
                  {row.height} ft
                </button>
              </th>
              <td className={CELL}>{row.sinkRate === null ? "—" : `${figure(row.sinkRate)} fpm`}</td>
              <td className={CELL}>{formatAngle(row.pitch)}</td>
              <td className={CELL}>{row.indicatedAirspeed === null ? "—" : `${figure(row.indicatedAirspeed)} kt`}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
