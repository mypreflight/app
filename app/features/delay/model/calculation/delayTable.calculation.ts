import type { DelayReport } from "~/features/delay/model/delay.model";
import type { DelayReview } from "~/features/delay/model/delayReview.model";
import { dayRangeOf, isWithinDays } from "~/shared/lib/dayRange";
import { anyOfFilter, type TableFilter, textFilter } from "~/shared/lib/tableFilters";
import type { ListOrder } from "~/shared/ui/DataTable/dataTable.model";

const offBlockOf = ({ flight }: DelayReview) => flight.timesheet.scheduled.offBlockTime;

export function reportsToShow({ delayRequest }: DelayReview): DelayReport[] {
  return delayRequest.hasPendingReports ? delayRequest.pendingReports : delayRequest.reports;
}

export function byOffBlock(reviews: DelayReview[], order: ListOrder): DelayReview[] {
  const direction = order === "oldest" ? 1 : -1;

  return reviews.toSorted((left, right) => direction * (offBlockOf(left).getTime() - offBlockOf(right).getTime()));
}

export const DELAY_FILTERS: TableFilter<DelayReview>[] = [
  textFilter("search", ({ flight }) => [
    flight.flightNumber,
    flight.flightNumberWithoutSpaces,
    flight.aircraft.registration,
    flight.operator.shortName,
  ]),
  {
    params: ["from", "to"],
    accepts: (review, params) => isWithinDays(dayRangeOf(params.get("from"), params.get("to")), offBlockOf(review)),
  },
  anyOfFilter("departure", ({ flight }) => [flight.departureAirport.id]),
  anyOfFilter("arrival", ({ flight }) => [flight.destinationAirport.id]),
  anyOfFilter("captain", ({ flight }) => (flight.pilot === null ? [] : [flight.pilot.id])),
  anyOfFilter("reason", (review) => reportsToShow(review).map(({ reasonCode }) => reasonCode)),
];
