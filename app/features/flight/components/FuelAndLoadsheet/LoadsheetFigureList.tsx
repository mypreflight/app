import React from "react";
import type { FlightServiceType, Loadsheet } from "~/features/flight/model/flight.model";
import { crewComplement } from "~/features/flight/model/mapper/loadsheets.mapper";
import { occupantsLabel } from "~/features/flight/model/mapper/occupants.mapper";
import { FIGURE_LABEL } from "~/shared/ui/Display/FigureLabel";

type FigureProps = {
  label: string;
  value: string;
  unit?: string;
};

function Figure({ label, value, unit }: FigureProps) {
  return (
    <div className="flex flex-col">
      <dt className={`whitespace-nowrap ${FIGURE_LABEL}`}>{label}</dt>
      <dd className="font-mono text-sm font-bold tabular-nums text-gray-900 dark:text-white">
        {value}
        {unit && <span className="ms-0.5 text-xs font-normal text-gray-500 dark:text-gray-400">{unit}</span>}
      </dd>
    </div>
  );
}

type LoadsheetFigureListProps = {
  loadsheet: Loadsheet;
  serviceType: FlightServiceType;
};

export function LoadsheetFigureList({ loadsheet, serviceType }: LoadsheetFigureListProps) {
  return (
    <dl className="flex flex-wrap gap-x-6 gap-y-2">
      <Figure label={occupantsLabel(serviceType)} value={loadsheet.passengers.toString()} />
      <Figure label="Crew" value={crewComplement(loadsheet.flightCrew)} />
      <Figure label="ZFW" value={loadsheet.zeroFuelWeight.toString()} unit="t" />
      <Figure label="Payload" value={loadsheet.payload.toString()} unit="t" />
      <Figure label="Cargo" value={loadsheet.cargo.toString()} unit="t" />
      <Figure label="Block fuel" value={loadsheet.blockFuel.toString()} unit="t" />
    </dl>
  );
}
