import type { SimulationCaveat } from "~/features/debrief/model/debrief.model";

const ABSENT = "—";
const LEVEL_DEGREES = 0.5;
const LONG_MOMENT_S = 100;

function rounded(value: number | null, unit: string, digits = 0): string {
  return value === null ? ABSENT : `${figure(value, digits)} ${unit}`;
}

export function figure(value: number | null, digits = 0): string {
  if (value === null) {
    return ABSENT;
  }

  const fixed = Math.abs(value) < 0.5 / 10 ** digits ? 0 : value;

  return fixed.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function formatFeet(value: number | null): string {
  return rounded(value, "ft");
}

export function formatKnots(value: number | null): string {
  return rounded(value, "kt");
}

export function formatMetres(value: number | null): string {
  return rounded(value, "m");
}

export function formatSinkRate(value: number | null): string {
  return rounded(value, "fpm");
}

export function formatG(value: number | null): string {
  return rounded(value, "G", 2);
}

export function formatAngle(value: number | null): string {
  return value === null ? ABSENT : `${figure(value, 1)}°`;
}

export function sideOf(right: number): string {
  if (Math.abs(right) < 0.05) {
    return "On the centreline";
  }

  return right > 0 ? "To the right" : "To the left";
}

export function formatOffset(right: number): string {
  const metres = figure(Math.abs(right), Math.abs(right) < 10 ? 1 : 0);

  return Math.abs(right) < 0.05 ? "0 m" : `${metres} m ${right > 0 ? "right" : "left"}`;
}

export function describeBank(bank: number | null): string | undefined {
  if (bank === null) {
    return undefined;
  }

  return Math.abs(bank) < LEVEL_DEGREES
    ? "Wings level"
    : `Banked ${figure(Math.abs(bank), 1)}° ${bank > 0 ? "right" : "left"}`;
}

export function formatMoment(milliseconds: number): string {
  const seconds = Math.round(milliseconds / 100) / 10;
  const sign = seconds < 0 ? "−" : "+";
  const size = Math.abs(seconds);

  if (size < LONG_MOMENT_S) {
    return `${size === 0 ? "" : sign}${size.toFixed(1)} s`;
  }

  return `${sign}${Math.floor(size / 60)}:${String(Math.floor(size % 60)).padStart(2, "0")}`;
}

export function describeCaveat({ highestRate, slewed }: SimulationCaveat): string {
  if (slewed) {
    return "Slew mode was on during this part of the flight, so these figures don't show how it was flown.";
  }

  return highestRate === null || highestRate < 1
    ? "The simulator ran slower than real time here, so the rates and times below may be off."
    : `The simulator ran at up to ${highestRate}× here, so the rates and times below may be off.`;
}
