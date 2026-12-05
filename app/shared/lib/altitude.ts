import { padZero } from "~/shared/lib/time";

const FLIGHT_LEVEL_FLOOR_FEET = 18_000;

export type AltitudeScale = "auto" | "feet" | "flightLevel";

export type AltitudeParts = {
  prefix: string | null;
  value: string;
  unit: string | null;
};

export function altitudeParts(feet: number, scale: AltitudeScale = "auto"): AltitudeParts {
  const asFlightLevel = scale === "flightLevel" || (scale === "auto" && feet >= FLIGHT_LEVEL_FLOOR_FEET);

  if (asFlightLevel) {
    return { prefix: "FL", value: padZero(Math.round(feet / 100), 3), unit: null };
  }

  return { prefix: null, value: Math.round(feet).toLocaleString("en-GB"), unit: "ft" };
}

export function altitudeText({ prefix, value, unit }: AltitudeParts): string {
  return `${prefix ?? ""}${value}${unit === null ? "" : ` ${unit}`}`;
}
