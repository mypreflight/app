import React, { type ReactNode, useMemo } from "react";
import { LiveTelemetry } from "~/features/flight/components/Map/Box/Overlay/LiveTelemetry";
import { profileExtremes, profileSamples } from "~/features/flight/model/calculation/verticalProfile.calculation";
import type { FlightPathElement } from "~/features/flight/model/flight.model";
import { FormattedIcaoTime } from "~/shared/ui/Date/FormattedIcaoTime";
import { FIGURE_LABEL } from "~/shared/ui/Display/FigureLabel";
import { FormattedAltitude } from "~/shared/ui/Display/FormattedAltitude";

type Props = {
  path: FlightPathElement[];
  point: FlightPathElement | null;
  idle?: "extremes" | "latest";
};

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

export function ProfileReadout({ path, point, idle = "extremes" }: Props) {
  const extremes = useMemo(() => profileExtremes(profileSamples(path)), [path]);

  if (point !== null) {
    return (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="font-mono text-xs font-bold tabular-nums text-gray-900 dark:text-white">
          <FormattedIcaoTime date={new Date(point.date)} />
        </span>
        <LiveTelemetry point={point} />
      </div>
    );
  }

  if (idle === "latest") {
    return <LiveTelemetry point={path.at(-1)} />;
  }

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      {extremes.altitude !== null && (
        <Stat label="Max ALT" value={<FormattedAltitude feet={extremes.altitude} scale="feet" />} />
      )}
      {extremes.groundSpeed !== null && <Stat label="Max GS" value={`${Math.round(extremes.groundSpeed)} kt`} />}
    </div>
  );
}
