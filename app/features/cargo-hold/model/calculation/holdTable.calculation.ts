import { defaultVariantOf } from "~/features/cargo-hold/model/calculation/cargoHold.calculation";
import type { AircraftHoldLayout, HoldDeckName } from "~/features/cargo-hold/model/cargoHold.model";
import type { NamedHoldLayout } from "~/features/cargo-hold/model/namedHoldLayout.model";
import { anyOfFilter, type TableFilter, textFilter } from "~/shared/lib/tableFilters";

export function decksOf(layout: AircraftHoldLayout): HoldDeckName[] {
  return defaultVariantOf(layout)?.decks.map(({ deck }) => deck) ?? [];
}

export const HOLD_FILTERS: TableFilter<NamedHoldLayout>[] = [
  textFilter("type", ({ type, name }) => [type, name]),
  textFilter("variant", ({ variants }) => variants.map(({ id }) => id)),
  anyOfFilter("deck", decksOf),
];
