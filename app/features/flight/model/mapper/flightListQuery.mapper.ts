import type { FlightPhase } from "~/features/flight/model/flight.model";
import { type FlightFilters, type FlightListQuery, NO_CAPTAIN } from "~/features/flight/model/flightListQuery.model";
import { dayRangeOf, isAnyDay } from "~/shared/lib/dayRange";

export const FLIGHTS_PER_PAGE = 20;

const MAX_CHOICES = 50;
const MAX_SEARCH = 50;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function choices(params: URLSearchParams, name: string, isValid: (value: string) => boolean): string[] {
  return [...new Set(params.getAll(name))].filter(isValid).slice(0, MAX_CHOICES);
}

const isUuid = (value: string) => UUID.test(value);

export function toFlightListQuery(params: URLSearchParams, statuses: string[]): FlightListQuery {
  return {
    search: (params.get("search") ?? "").trim().slice(0, MAX_SEARCH),
    departure: choices(params, "departure", isUuid),
    arrival: choices(params, "arrival", isUuid),
    captain: choices(params, "captain", (value) => value === NO_CAPTAIN || isUuid(value)),
    status: choices(params, "status", (value) => statuses.includes(value)),
    scheduled: dayRangeOf(params.get("scheduledFrom"), params.get("scheduledTo")),
    order: params.get("order") === "oldest" ? "oldest" : "newest",
    isGrouped: params.get("grouping") !== "off",
  };
}

export function countFlightFilters(filters: FlightFilters): number {
  const { search, departure, arrival, captain, status, scheduled } = filters;

  return [
    search !== "",
    departure.length > 0,
    arrival.length > 0,
    captain.length > 0,
    status.length > 0,
    !isAnyDay(scheduled),
  ].filter(Boolean).length;
}

export function toFlightPageParams(phase: FlightPhase, query: FlightListQuery, page: number): URLSearchParams {
  const { search, departure, arrival, captain, status, scheduled, order } = query;
  const params = new URLSearchParams({ phase, page: String(page), limit: String(FLIGHTS_PER_PAGE) });
  params.set("order", order === "oldest" ? "asc" : "desc");
  if (search !== "") params.set("search", search);
  if (scheduled.from !== null) params.set("scheduledFrom", scheduled.from);
  if (scheduled.to !== null) params.set("scheduledTo", scheduled.to);
  for (const value of departure) params.append("departure", value);
  for (const value of arrival) params.append("arrival", value);
  for (const value of captain) params.append("captain", value);
  for (const value of status) params.append("status", value);

  return params;
}

export function toFlightTotalParams(phase: FlightPhase): URLSearchParams {
  return new URLSearchParams({ phase, page: "1", limit: "1" });
}
