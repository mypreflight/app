import React from "react";
import { twMerge } from "tailwind-merge";
import { arrivalPunctuality } from "~/features/flight/model/calculation/flightRecord.calculation";
import type { Timesheet } from "~/features/flight/model/flight.model";
import type { Punctuality } from "~/features/flight/model/flightRecord.model";

const TONES: Record<Punctuality["kind"], string> = {
  on_time: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  early: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  late: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
};

type FigureProps = {
  children: string;
};

function Figure({ children }: FigureProps) {
  return <span className="me-1 font-mono normal-case tracking-normal">{children}</span>;
}

type DescriptionProps = {
  punctuality: Punctuality;
};

function Description({ punctuality }: DescriptionProps) {
  switch (punctuality.kind) {
    case "on_time":
      return <>On time</>;
    case "late":
      return (
        <>
          <Figure>{`+${punctuality.minutes} min`}</Figure>late
        </>
      );
    case "early":
      return (
        <>
          <Figure>{`${punctuality.minutes} min`}</Figure>early
        </>
      );
  }
}

type Props = {
  timesheet: Timesheet;
  className?: string;
};

export function ArrivalPunctualityBadge({ timesheet, className }: Props) {
  const punctuality = arrivalPunctuality(timesheet);

  if (punctuality === null) {
    return null;
  }

  return (
    <span
      title="On-block against schedule"
      className={twMerge(
        "inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide",
        TONES[punctuality.kind],
        className,
      )}
    >
      <Description punctuality={punctuality} />
    </span>
  );
}
