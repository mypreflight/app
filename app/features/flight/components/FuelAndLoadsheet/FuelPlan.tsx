import React from "react";
import { HiInformationCircle } from "react-icons/hi2";
import { BuildUpLine } from "~/features/flight/components/FuelAndLoadsheet/BuildUpLine";
import {
  minimumTakeoffFuel,
  plannedLandingFuel,
  plannedTakeoffFuel,
} from "~/features/flight/model/calculation/fuelSummary.calculation";
import type { FuelBreakdown, Timesheet } from "~/features/flight/model/flight.model";
import { durationMinutes, formatCompactDuration } from "~/shared/lib/time";

const NO_ESTIMATE = "-";

function shortenContingencyRule(rule: string): string {
  return rule.split(" of ")[0].trim();
}

type Props = {
  fuel: FuelBreakdown | null;
  timesheet?: Timesheet;
  alternate?: string;
};

export function FuelPlan({ fuel, timesheet, alternate }: Props) {
  if (!fuel) {
    return (
      <div className="flex items-center gap-3 rounded-lg border border-dashed border-gray-300 bg-gray-50/40 px-4 py-5 text-sm text-gray-500 dark:border-gray-700 dark:bg-gray-900/40 dark:text-gray-400">
        <HiInformationCircle className="size-5 shrink-0 text-gray-500 dark:text-gray-400" />
        <span>Fuel figures are not available for this loadsheet.</span>
      </div>
    );
  }

  const required: [string, number | undefined][] = [
    ["ETOPS", fuel.etops],
    ["MEL", fuel.mel],
  ];
  const additions: [string, number | undefined][] = [
    ["ATC", fuel.atc],
    ["Weather", fuel.wxx],
    ["Extra", fuel.extra],
    ["Tankering", fuel.tankering],
  ];
  const shown = (entries: [string, number | undefined][]) =>
    entries.filter((entry): entry is [string, number] => Boolean(entry[1]));
  const shownRequired = shown(required);
  const shownAdditions = shown(additions);
  const contingencyNote =
    typeof fuel.contingencyType === "string" ? shortenContingencyRule(fuel.contingencyType) : undefined;
  const landing = plannedLandingFuel(fuel);
  const planAlternate = landing - fuel.alternate;
  const minimum = minimumTakeoffFuel(fuel);
  const takeoff = plannedTakeoffFuel(fuel);

  const schedule = timesheet ? (timesheet.estimated ?? timesheet.scheduled) : undefined;
  const flow = fuel.averageFuelFlow ?? 0;
  const burnTime = (tons: number): string | undefined =>
    timesheet ? (flow > 0 ? formatCompactDuration((tons / flow) * 60) : NO_ESTIMATE) : undefined;
  const between = (start: Date | undefined, end: Date | undefined): string | undefined =>
    start && end ? formatCompactDuration(durationMinutes(start, end)) : undefined;

  return (
    <Section title="Fuel breakdown">
      <BuildUpLine
        tight
        label="Trip"
        value={fuel.trip}
        duration={between(schedule?.takeoffTime, schedule?.arrivalTime)}
      />
      <BuildUpLine
        tight
        label="Contingency"
        value={fuel.contingencyAmount}
        note={contingencyNote}
        duration={burnTime(fuel.contingencyAmount)}
      />
      <BuildUpLine
        tight
        label="Alternate"
        value={fuel.alternate}
        note={alternate}
        duration={burnTime(fuel.alternate)}
      />
      <BuildUpLine tight label="Final reserve" value={fuel.reserve} duration={burnTime(fuel.reserve)} />
      {shownRequired.map(([label, value]) => (
        <BuildUpLine tight key={label} label={label} value={value} duration={burnTime(value)} />
      ))}
      <BuildUpLine tight subtotal label="Minimum takeoff fuel" value={minimum} duration={burnTime(minimum)} />
      {shownAdditions.map(([label, value]) => (
        <BuildUpLine tight key={label} label={label} value={value} duration={burnTime(value)} addition />
      ))}
      <BuildUpLine tight subtotal label="Takeoff fuel" value={takeoff} duration={burnTime(takeoff)} />
      <BuildUpLine
        tight
        addition
        label="Taxi"
        value={fuel.taxi}
        duration={between(schedule?.offBlockTime, schedule?.takeoffTime)}
      />
      <BuildUpLine tight label="Block fuel" value={fuel.block} duration={burnTime(fuel.block)} total />
      <BuildUpLine tight label="Planned fuel at destination" value={landing} duration={burnTime(landing)} />
      {fuel.alternate > 0 && (
        <BuildUpLine tight label="Planned fuel at alternate" value={planAlternate} duration={burnTime(planAlternate)} />
      )}
    </Section>
  );
}

type SectionProps = {
  title: string;
  children: React.ReactNode;
};

export function Section({ title, children }: SectionProps) {
  return (
    <div>
      <h3 className="mb-1 text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400">{title}</h3>
      {children}
    </div>
  );
}
