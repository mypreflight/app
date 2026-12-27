import type { PlannedRouteFix } from "~/features/route/model/route.model";

export type LandingFuel = {
  /** The last fix the pilot reported fuel at, which the figures are corrected by. */
  lastReport: PlannedRouteFix | null;
  /** Kilograms over the plan at that fix; null without a report or a planned figure. */
  difference: number | null;
  expected: number | null;
  overMinimum: number | null;
};

export function landingFuel(fixes: PlannedRouteFix[]): LandingFuel {
  const destination = fixes.at(-1);
  const lastReport = fixes.findLast(({ fuelReport }) => fuelReport !== null) ?? null;
  const actual = lastReport?.fuelReport?.actualOnBoard ?? null;
  const plannedThere = lastReport?.fuel.plannedOnBoard ?? null;
  const difference = actual === null || plannedThere === null ? null : actual - plannedThere;
  const planned = destination?.fuel.plannedOnBoard ?? null;
  const minimum = destination?.fuel.minimumOnBoard ?? null;
  const expected = planned === null ? null : planned + (difference ?? 0);

  return {
    lastReport,
    difference,
    expected,
    overMinimum: expected === null || minimum === null ? null : expected - minimum,
  };
}
