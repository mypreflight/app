import React from "react";
import type { Airport } from "~/features/airport";
import { useCurrentFlight } from "~/features/flight/hooks/useCurrentFlight";
import type { Operator } from "~/features/operator";
import { PilotRotationLegs } from "~/features/rotation/components/PilotRotationLegs";
import { RotationCancellationNotice } from "~/features/rotation/components/RotationCancellationNotice";
import { RotationMap } from "~/features/rotation/components/RotationMap";
import { RotationRouteRibbon } from "~/features/rotation/components/RotationRouteRibbon";
import { RotationStatusBadge } from "~/features/rotation/components/RotationStatusBadge";
import { RotationTmi } from "~/features/rotation/components/RotationTmi";
import { formatBlockTime } from "~/features/rotation/model/mapper/blockTime.mapper";
import type { Rotation } from "~/features/rotation/model/rotation.model";
import { FigureLabel } from "~/shared/ui/Display/FigureLabel";
import { Container } from "~/shared/ui/Layout/Container";
import { PageHeader } from "~/shared/ui/Shell/PageHeader";

type Props = {
  rotation: Rotation;
  airports: Airport[];
  operator: Operator | null;
};

type MetricProps = {
  label: string;
  value: React.ReactNode;
};

function Metric({ label, value }: MetricProps) {
  return (
    <div className="flex items-baseline gap-1.5">
      <FigureLabel>{label}</FigureLabel>
      <span className="font-mono text-sm font-bold tabular-nums text-gray-900 dark:text-white">{value}</span>
    </div>
  );
}

export function PilotRotationDetails({ rotation, airports, operator }: Props) {
  const { currentFlight } = useCurrentFlight();
  const activeLeg = rotation.activeLeg(currentFlight?.id ?? null);
  const legCount = rotation.legs.length;

  return (
    <div className="pb-6">
      <PageHeader crumbs={[{ label: "Rotations", to: "/rotations" }, { label: rotation.name }]} />

      <Container padding="spacious" className="mb-4 gap-5">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="block text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
              Rotation
            </span>
            <h1 className="mt-1 break-words text-3xl font-bold text-gray-900 dark:text-white">{rotation.name}</h1>
            {operator && (
              <span className="mt-1 block truncate text-sm font-semibold text-gray-700 dark:text-gray-300">
                {operator.shortName}
                <span className="ms-1.5 font-mono text-xs font-medium text-gray-500 dark:text-gray-400">
                  {operator.icaoCode}
                </span>
              </span>
            )}
          </div>
          <div className="flex shrink-0 flex-col items-end gap-2">
            <RotationStatusBadge status={rotation.status} size="sm" />
            <RotationTmi />
          </div>
        </header>

        <RotationRouteRibbon rotation={rotation} airports={airports} activeLegId={activeLeg?.id ?? null} />

        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-gray-100 pt-4 dark:border-gray-800">
          <Metric label="Legs" value={legCount} />
          <Metric label="Block time" value={formatBlockTime(rotation.totalBlockTime)} />
          <Metric label="Flown" value={`${rotation.completedLegs.length}/${legCount}`} />
        </div>
      </Container>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-4">
          <PilotRotationLegs rotation={rotation} currentFlightId={currentFlight?.id ?? null} />
          {rotation.isCanceled && <RotationCancellationNotice rotation={rotation} />}
        </div>
        <RotationMap rotation={rotation} airports={airports} />
      </div>
    </div>
  );
}
