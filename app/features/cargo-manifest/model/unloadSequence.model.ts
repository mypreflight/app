import type { DoorSide } from "~/features/cargo-hold/model/cargoHold.model";
import type { CargoUnitEntry } from "~/features/cargo-manifest/model/cargoManifest.model";

export type UnloadEntry = {
  unit: CargoUnitEntry;
  compartment: number | null;
  doorSide: DoorSide | null;
  tightestConnectionMinutes: number | null;
};

export type UnloadSequence = {
  order: UnloadEntry[];
  remainingAboard: UnloadEntry[];
  derivedFrom: string[];
  compartmentKnown: boolean;
};

export const UNLOAD_DERIVED_FROM = [
  "premium cabin baggage",
  "what each shipment is doing on this flight",
  "time to the onward connection",
  "whether the unit transfers intact",
  "the point the unit is built for",
];
