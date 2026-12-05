import type { HoldCompartment, HoldDeck, HoldPosition } from "~/features/cargo-hold/model/cargoHold.model";

export type PositionPlacement = {
  position: HoldPosition;
  start: number;
  length: number;
  top: number;
  height: number;
  tapered: boolean;
};

export type CompartmentPlacement = {
  compartment: HoldCompartment;
  start: number;
  length: number;
  rows: number;
  positions: PositionPlacement[];
};

export type DeckPlacement = {
  deck: HoldDeck;
  compartments: CompartmentPlacement[];
  acrossMm: number;
  heightPx: number;
};

export type HoldFrame = {
  decks: DeckPlacement[];
};
