import type { ReactNode } from "react";
import type { FlightPathElement } from "~/features/flight/model/flight.model";
import { formatDegrees } from "~/shared/lib/geo";
import { FIGURE_LABEL } from "~/shared/ui/Display/FigureLabel";
import { FormattedAltitude } from "~/shared/ui/Display/FormattedAltitude";

type Props = {
  point: FlightPathElement | undefined;
};

function formatGroundSpeed(groundSpeed: number | undefined): string {
  if (groundSpeed === undefined) return "—";
  return `${Math.round(groundSpeed)} kt`;
}

function formatTrack(track: number | undefined): string {
  if (track === undefined) return "—";
  return formatDegrees(track);
}

function formatVerticalRate(verticalRate: number | undefined): string {
  if (verticalRate === undefined) return "—";
  const rounded = Math.round(verticalRate);
  const sign = rounded > 0 ? "+" : "";
  return `${sign}${rounded.toLocaleString("en-US")} fpm`;
}

export function LiveTelemetry({ point }: Props) {
  if (!point) return null;

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <Stat
        label="ALT"
        value={point.altitude === undefined ? "—" : <FormattedAltitude feet={point.altitude} scale="feet" />}
      />
      <Stat label="GS" value={formatGroundSpeed(point.groundSpeed)} />
      <Stat label="TRK" value={formatTrack(point.track)} />
      <Stat label="V/S" value={formatVerticalRate(point.verticalRate)} />
    </div>
  );
}

type StatProps = {
  label: string;
  value: ReactNode;
};

function Stat({ label, value }: StatProps) {
  return (
    <span className="flex items-baseline gap-1 whitespace-nowrap">
      <span className={FIGURE_LABEL}>{label}</span>
      <span className="font-mono text-xs font-semibold tabular-nums text-gray-800 dark:text-gray-100">{value}</span>
    </span>
  );
}
