import React from "react";
import { FaPlaneArrival, FaPlaneDeparture } from "react-icons/fa6";
import { twMerge } from "tailwind-merge";
import { ABSENT } from "~/features/route/model/routeFigures.model";

type Props = {
  end: "departure" | "arrival";
  icao: string;
  runway: string | null;
  procedure: string | null;
};

type FieldProps = {
  label: string;
  value: string | null;
};

function Field({ label, value }: FieldProps) {
  return (
    <div className="flex flex-col">
      <dt className="text-xs text-gray-500 dark:text-gray-400">{label}</dt>
      <dd
        className={twMerge(
          "font-mono text-base font-bold leading-6 text-gray-900 dark:text-white",
          value === null && "font-normal text-gray-400 dark:text-gray-500",
        )}
      >
        {value ?? ABSENT}
      </dd>
    </div>
  );
}

export function RouteEndCard({ end, icao, runway, procedure }: Props) {
  const isDeparture = end === "departure";
  const Icon = isDeparture ? FaPlaneDeparture : FaPlaneArrival;
  const title = isDeparture ? "Departure" : "Arrival";

  return (
    <section
      aria-label={title}
      className="min-w-[15rem] flex-1 rounded-xl border border-gray-200 px-3 py-2 dark:border-gray-700"
    >
      <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
        <Icon aria-hidden={true} className="size-3" />
        {title}
      </h3>
      <dl className="mt-1 flex gap-5">
        <Field label="Airport" value={icao} />
        <Field label="Runway" value={runway} />
        <Field label={isDeparture ? "SID" : "STAR"} value={procedure} />
      </dl>
    </section>
  );
}
