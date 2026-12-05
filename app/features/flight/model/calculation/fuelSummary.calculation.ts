import type { FuelBreakdown, Loadsheet } from "~/features/flight/model/flight.model";

const MINUTES_PER_HOUR = 60;
const SAME_TONNES = 0.005;

export function plannedLandingFuel(fuel: FuelBreakdown): number {
  return fuel.planLanding ?? fuel.block - fuel.taxi - fuel.trip;
}

export function plannedTakeoffFuel(fuel: FuelBreakdown): number {
  return fuel.planTakeoff ?? fuel.block - fuel.taxi;
}

export function burnMinutes(fuel: FuelBreakdown, tonnes: number): number | null {
  const flow = fuel.averageFuelFlow ?? 0;

  return flow > 0 ? (tonnes / flow) * MINUTES_PER_HOUR : null;
}

export function fuelEnduranceMinutes(fuel: FuelBreakdown): number | null {
  return burnMinutes(fuel, fuel.block);
}

export function blockFuelChange(final: Loadsheet, preliminary: Loadsheet | null): number | null {
  if (preliminary === null) {
    return null;
  }

  const change = final.blockFuel - preliminary.blockFuel;

  return Math.abs(change) < SAME_TONNES ? 0 : change;
}
