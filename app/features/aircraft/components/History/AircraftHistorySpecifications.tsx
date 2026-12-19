import React, { type ReactNode } from "react";
import { twMerge } from "tailwind-merge";
import type { Aircraft } from "~/features/aircraft/model/aircraft.model";
import { formatCruiseSpeed, formatWeightCategory } from "~/features/airframe/model/mapper/airframe.mapper";
import { FIGURE_LABEL } from "~/shared/ui/Display/FigureLabel";
import { FormattedAltitude } from "~/shared/ui/Display/FormattedAltitude";
import { TintedCard } from "~/shared/ui/Layout/TintedCard";
import { TINTED_FIGURE, TINTED_MUTED } from "~/shared/ui/Layout/tintedCardLayout";

type Props = {
  aircraft: Aircraft;
};

type FactProps = {
  label: string;
  className?: string;
  children: ReactNode;
};

function Fact({ label, className, children }: FactProps) {
  return (
    <div className={twMerge("flex min-w-0 flex-col gap-0.5", className)}>
      <dt className={twMerge("order-last", FIGURE_LABEL)}>{label}</dt>
      <dd className="min-w-0 text-sm text-gray-900 dark:text-white">{children}</dd>
    </div>
  );
}

export function AircraftHistorySpecifications({ aircraft }: Props) {
  const { airframe, baseAirport } = aircraft;

  return (
    <TintedCard title="Specifications">
      <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4 xl:grid-cols-7">
        <Fact label="Type code">
          <span className={TINTED_FIGURE}>{airframe.type}</span>
        </Fact>
        <Fact label="Cruise speed">
          <span className={TINTED_FIGURE}>{formatCruiseSpeed(airframe.cruiseSpeed)}</span>
        </Fact>
        <Fact label="Service ceiling">
          <span className={TINTED_FIGURE}>
            <FormattedAltitude feet={airframe.serviceCeiling} scale="feet" />
          </span>
        </Fact>
        <Fact label="Wake category">
          <span className="font-semibold">{formatWeightCategory(airframe.weightCategory)}</span>
        </Fact>
        <Fact label="SELCAL">
          <span className={TINTED_FIGURE}>{aircraft.selcal || "–"}</span>
        </Fact>
        <Fact label="ETOPS">
          {aircraft.etopsThresholdMinutes ? (
            <span className={TINTED_FIGURE}>{aircraft.etopsThresholdMinutes} min</span>
          ) : (
            <span className="font-semibold">Not certified</span>
          )}
        </Fact>
        <Fact label="Base" className="col-span-2 sm:col-span-1">
          {baseAirport ? (
            <span className="flex min-w-0 items-baseline gap-2">
              <span className={TINTED_FIGURE}>{baseAirport.iataCode}</span>
              <span className={twMerge("truncate", TINTED_MUTED)} title={baseAirport.name}>
                {baseAirport.name}
              </span>
            </span>
          ) : (
            <span className={TINTED_MUTED}>None assigned</span>
          )}
        </Fact>
      </dl>
    </TintedCard>
  );
}
