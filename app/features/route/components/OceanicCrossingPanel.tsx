import { Badge } from "flowbite-react";
import React from "react";
import { twMerge } from "tailwind-merge";
import { oceanicFixes } from "~/features/flight/model/calculation/routeMilestones.calculation";
import { translateOceanicDirection, translateOceanicRouting } from "~/features/route/i18n";
import {
  type OceanicCrossing,
  OceanicDirection,
  OceanicRouting,
  type OceanicTrack,
  type PlannedRouteFix,
} from "~/features/route/model/route.model";
import { ABSENT } from "~/features/route/model/routeFigures.model";
import { formatDate } from "~/shared/lib/time";
import { FieldLabel } from "~/shared/ui/Display/FieldLabel";
import { FigureLabel } from "~/shared/ui/Display/FigureLabel";
import { FormattedFlightLevels } from "~/shared/ui/Display/FormattedAltitude";
import { MetaRow } from "~/shared/ui/Display/MetaRow";
import { CardHeader } from "~/shared/ui/Layout/CardHeader";
import { Container } from "~/shared/ui/Layout/Container";

type Props = {
  crossing: OceanicCrossing;
  fixes: PlannedRouteFix[];
};

const ROUTING_COLOR: Record<OceanicRouting, string> = {
  [OceanicRouting.Track]: "info",
  [OceanicRouting.TrackGeometry]: "warning",
  [OceanicRouting.Random]: "gray",
};

function formatValidity(from: string | null, to: string | null): string {
  if (from === null || to === null) {
    return ABSENT;
  }

  return `${formatDate(new Date(from))} — ${formatDate(new Date(to))}`;
}

function plannedLevels(crossing: OceanicCrossing, fixes: PlannedRouteFix[]): number[] {
  return [...new Set(oceanicFixes(fixes, crossing).map((fix) => fix.altitude / 100))];
}

type TrackDetailProps = {
  track: OceanicTrack;
  planned: number[];
};

function TrackDetail({ track, planned }: TrackDetailProps) {
  return (
    <div className="flex flex-col gap-2">
      <MetaRow label="Track" value={<span className="font-mono">{track.identifier}</span>} />
      <MetaRow label="Direction" value={translateOceanicDirection(track.direction)} />
      <MetaRow label="Message" value={<span className="font-mono">TMI {track.tmi}</span>} />
      <MetaRow label="Issuing OCA" value={<span className="font-mono">{track.issuingOca ?? ABSENT}</span>} />
      <MetaRow
        label="Levels"
        value={
          <span className="font-mono">
            {track.levels.length === 0 ? ABSENT : <FormattedFlightLevels levels={track.levels} planned={planned} />}
          </span>
        }
      />
      <MetaRow
        label="Valid"
        value={<span className="font-mono">{formatValidity(track.validFrom, track.validTo)}</span>}
      />
      {track.route !== null && (
        <div className="mt-1 border-t border-gray-200 pt-2 dark:border-gray-800">
          <FigureLabel>Track route</FigureLabel>
          <p className="mt-1 break-words font-mono text-sm text-gray-800 dark:text-gray-100">{track.route}</p>
        </div>
      )}
    </div>
  );
}

type TrackMessageProps = {
  tracks: OceanicTrack[];
  flownIdentifier: string | null;
  planned: number[];
};

function TrackMessage({ tracks, flownIdentifier, planned }: TrackMessageProps) {
  return (
    <div className="mt-1 border-t border-gray-200 pt-3 dark:border-gray-800">
      <FieldLabel>Track message ({tracks.length} published)</FieldLabel>
      <table className="mt-2 w-full text-left">
        <thead>
          <tr className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
            <th scope="col" className="pb-1 pe-3">
              Id
            </th>
            <th scope="col" className="pb-1 pe-3">
              Dir
            </th>
            <th scope="col" className="pb-1">
              Levels
            </th>
          </tr>
        </thead>
        <tbody>
          {tracks.map((track) => {
            const isFlown = track.identifier === flownIdentifier;

            return (
              <tr
                key={`${track.identifier}-${track.direction}`}
                className={
                  isFlown ? "bg-indigo-50 font-bold dark:bg-indigo-500/10" : "text-gray-600 dark:text-gray-300"
                }
              >
                <td className="py-0.5 pe-3 font-mono text-sm">{track.identifier}</td>
                <td className="py-0.5 pe-3 font-mono text-sm">
                  {track.direction === OceanicDirection.East ? "E" : "W"}
                </td>
                <td className={twMerge("py-0.5 font-mono text-sm tabular-nums", isFlown && "font-normal")}>
                  {track.levels.length === 0 ? (
                    ABSENT
                  ) : (
                    <FormattedFlightLevels levels={track.levels} planned={isFlown ? planned : []} />
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function OceanicCrossingPanel({ crossing, fixes }: Props) {
  const flown = crossing.tracks.find((track) => track.identifier === crossing.trackId) ?? null;
  const planned = plannedLevels(crossing, fixes);

  return (
    <Container header={<CardHeader title="Oceanic crossing" />} padding="spacious">
      <div className="flex flex-wrap items-center gap-2">
        <Badge color={ROUTING_COLOR[crossing.routing]}>{translateOceanicRouting(crossing.routing)}</Badge>
        {crossing.direction !== null && <Badge color="gray">{translateOceanicDirection(crossing.direction)}</Badge>}
      </div>

      {flown !== null && <TrackDetail track={flown} planned={planned} />}

      {flown === null && crossing.routing !== OceanicRouting.Random && (
        <p className="text-sm text-gray-500 dark:text-gray-400">
          The plan names track {crossing.trackId ?? ABSENT}, which the published message does not carry.
        </p>
      )}

      {crossing.tracks.length > 0 && (
        <TrackMessage tracks={crossing.tracks} flownIdentifier={crossing.trackId} planned={planned} />
      )}
    </Container>
  );
}
