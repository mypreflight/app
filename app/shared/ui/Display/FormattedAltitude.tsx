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

export function FormattedFlightLevels({ levels }: { levels: number[] }) {
  return (
    <span className="whitespace-nowrap">
      <span className={ALTITUDE_MARK}>FL</span>
      {levels.map((level) => altitudeParts(level * 100, "flightLevel").value).join(" · ")}
    </span>
  );
}
