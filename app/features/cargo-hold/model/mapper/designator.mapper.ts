import { HoldDeckName, type LoadingPosition, PositionSide } from "~/features/cargo-hold/model/cargoHold.model";

const SIDE_SUFFIX: Record<PositionSide, string> = {
  [PositionSide.Left]: "L",
  [PositionSide.Right]: "R",
  [PositionSide.Full]: "P",
};

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function designatorOf({ deck, compartment, row, side }: LoadingPosition): string {
  const ordinal = deck === HoldDeckName.Main ? LETTERS[row - 1] : `${compartment}${row}`;

  return `${ordinal}${SIDE_SUFFIX[side]}`;
}
