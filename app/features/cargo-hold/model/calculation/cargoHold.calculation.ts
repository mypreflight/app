import type {
  AircraftHoldLayout,
  HoldCompartment,
  HoldPosition,
  HoldVariant,
} from "~/features/cargo-hold/model/cargoHold.model";

export function defaultVariantOf(layout: AircraftHoldLayout): HoldVariant | null {
  return layout.variants.find((variant) => variant.isDefault) ?? layout.variants[0] ?? null;
}

export function variantById(layout: AircraftHoldLayout, id: string): HoldVariant | null {
  return layout.variants.find((variant) => variant.id === id) ?? null;
}

export function compartmentsOf(variant: HoldVariant): HoldCompartment[] {
  return variant.decks.flatMap((deck) => deck.compartments);
}

export function positionsOf(variant: HoldVariant): HoldPosition[] {
  return compartmentsOf(variant).flatMap((compartment) => compartment.positions);
}

export function positionCountOf(variant: HoldVariant): number {
  return positionsOf(variant).length;
}

export function volumeOf(variant: HoldVariant): number {
  return compartmentsOf(variant).reduce((sum, compartment) => sum + compartment.volumeM3, 0);
}

export function isMultiDeck(variant: HoldVariant): boolean {
  return variant.decks.length > 1;
}
