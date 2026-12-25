import type { CabinLayout } from "~/features/cabin-layout/model/cabinLayout.model";
import { LayoutState } from "~/features/cabin-layout/model/layoutState.model";
import { dayRangeOf, isWithinDays } from "~/shared/lib/dayRange";
import { anyOfFilter, type TableFilter, textFilter } from "~/shared/lib/tableFilters";

export function layoutStateOf({ retiredAt }: CabinLayout): LayoutState {
  return retiredAt === null ? LayoutState.InUse : LayoutState.Withdrawn;
}

export const CABIN_LAYOUT_FILTERS: TableFilter<CabinLayout>[] = [
  textFilter("search", ({ id, sourceSlugs }) => [id, ...sourceSlugs]),
  anyOfFilter("airline", ({ airlineIata }) => [airlineIata]),
  anyOfFilter("type", ({ aircraftIata }) => [aircraftIata]),
  {
    params: ["from", "to"],
    accepts: ({ firstSeenAt }, params) =>
      isWithinDays(dayRangeOf(params.get("from"), params.get("to")), new Date(firstSeenAt)),
  },
  anyOfFilter("status", (layout) => [layoutStateOf(layout)]),
];
