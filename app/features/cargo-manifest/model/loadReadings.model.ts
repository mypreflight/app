import type { HoldCompartment, HoldPosition } from "~/features/cargo-hold/model/cargoHold.model";
import type { LegendEntry, PositionAppearance } from "~/features/cargo-hold/model/holdReading.model";
import type { CargoUnitEntry, FlightCargoManifest } from "~/features/cargo-manifest/model/cargoManifest.model";

export type LoadedPosition = {
  unit: CargoUnitEntry | null;
  vacatedBy: string | null;
};

export type LoadIndex = {
  byPosition: Map<string, LoadedPosition>;
  compartments: Map<number, HoldCompartment>;
};

export type LoadReading = {
  key: string;
  label: string;
  appearanceOf: (position: HoldPosition, load: LoadIndex) => PositionAppearance;
  legendFor: (manifest: FlightCargoManifest) => LegendEntry[];
  distinguishes: (manifest: FlightCargoManifest) => boolean;
  nothingToShow: string;
};
