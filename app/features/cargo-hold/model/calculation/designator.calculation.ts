import type { LoadingPosition } from "~/features/cargo-hold/model/cargoHold.model";

export function samePosition(one: LoadingPosition, other: LoadingPosition): boolean {
  return (
    one.deck === other.deck && one.compartment === other.compartment && one.row === other.row && one.side === other.side
  );
}
