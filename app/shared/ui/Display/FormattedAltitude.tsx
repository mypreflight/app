import React from "react";
import { twMerge } from "tailwind-merge";
import { type AltitudeScale, altitudeParts } from "~/shared/lib/altitude";

export const ALTITUDE_MARK = "text-[0.8em] font-normal text-gray-500 dark:text-gray-400";

type Props = {
  feet: number;
  scale?: AltitudeScale;
};

export function FormattedAltitude({ feet, scale = "auto" }: Props) {
  const { prefix, value, unit } = altitudeParts(feet, scale);

  return (
    <span className="whitespace-nowrap">
      {prefix !== null && <span className={ALTITUDE_MARK}>{prefix}</span>}
      {value}
      {unit !== null && <span className={twMerge(ALTITUDE_MARK, "ms-px")}>{unit}</span>}
    </span>
  );
}

const PLANNED_LEVEL =
  "-mx-0.5 rounded-sm bg-indigo-100 px-0.5 font-bold text-indigo-800 dark:bg-indigo-500/30 dark:text-indigo-100";

type FormattedFlightLevelsProps = {
  levels: number[];
  planned?: number[];
};

export function FormattedFlightLevels({ levels, planned = [] }: FormattedFlightLevelsProps) {
  return (
    <span className="whitespace-nowrap">
      <span className={ALTITUDE_MARK}>FL</span>
      {levels.map((level, index) => {
        const { value } = altitudeParts(level * 100, "flightLevel");

        return (
          <React.Fragment key={level}>
            {index > 0 && " · "}
            {planned.includes(level) ? (
              <mark className={PLANNED_LEVEL}>
                {value}
                <span className="sr-only"> plan</span>
              </mark>
            ) : (
              value
            )}
          </React.Fragment>
        );
      })}
    </span>
  );
}
