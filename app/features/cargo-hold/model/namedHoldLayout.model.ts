import type { AircraftHoldLayout } from "~/features/cargo-hold/model/cargoHold.model";

export type NamedHoldLayout = AircraftHoldLayout & {
  name: string | null;
};
