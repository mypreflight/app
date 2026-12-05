import { type HoldPosition, UldBase } from "~/features/cargo-hold/model/cargoHold.model";

export function isPalletPosition(position: HoldPosition): boolean {
  return position.acceptedBases.some((base) => base === UldBase.A || base === UldBase.M);
}
