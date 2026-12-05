import { compartmentsOf } from "~/features/cargo-hold/model/calculation/cargoHold.calculation";
import type { HoldVariant } from "~/features/cargo-hold/model/cargoHold.model";
import { continuesBeyond } from "~/features/cargo-manifest/model/calculation/cargoManifest.calculation";
import type { CargoUnitEntry, FlightCargoManifest } from "~/features/cargo-manifest/model/cargoManifest.model";
import {
  UNLOAD_DERIVED_FROM,
  type UnloadEntry,
  type UnloadSequence,
} from "~/features/cargo-manifest/model/unloadSequence.model";

function tightestConnection(unit: CargoUnitEntry): number | null {
  const minutes = unit.shipments
    .filter(continuesBeyond)
    .map((shipment) => shipment.connectionMinutes)
    .filter((value): value is number => value !== null);

  return minutes.length === 0 ? null : Math.min(...minutes);
}

function staysAboard(unit: CargoUnitEntry): boolean {
  return unit.sealed && unit.beyondDestination !== null;
}

function rank(entry: UnloadEntry): number {
  if (entry.unit.priority) {
    return 0;
  }
  return entry.tightestConnectionMinutes === null ? 2 : 1;
}

export function unloadSequence(manifest: FlightCargoManifest, variant: HoldVariant | null): UnloadSequence {
  const doors = new Map(
    variant === null ? [] : compartmentsOf(variant).map((compartment) => [compartment.number, compartment.doorSide]),
  );

  const entries: UnloadEntry[] = manifest.units.map((unit) => ({
    unit,
    compartment: unit.compartment,
    doorSide: unit.compartment === null ? null : (doors.get(unit.compartment) ?? null),
    tightestConnectionMinutes: tightestConnection(unit),
  }));

  const order = entries
    .filter((entry) => !staysAboard(entry.unit))
    .sort((a, b) => {
      const byRank = rank(a) - rank(b);
      if (byRank !== 0) {
        return byRank;
      }
      const aMinutes = a.tightestConnectionMinutes ?? Number.POSITIVE_INFINITY;
      const bMinutes = b.tightestConnectionMinutes ?? Number.POSITIVE_INFINITY;
      if (aMinutes !== bMinutes) {
        return aMinutes - bMinutes;
      }
      return (a.compartment ?? 0) - (b.compartment ?? 0);
    });

  return {
    order,
    remainingAboard: entries.filter((entry) => staysAboard(entry.unit)),
    derivedFrom: UNLOAD_DERIVED_FROM,
    compartmentKnown: variant !== null,
  };
}
