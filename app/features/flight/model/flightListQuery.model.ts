import type { Flight } from "~/features/flight/model/flight.model";
import type { DayRange, ListOrder } from "~/shared/ui/DataTable/dataTable.model";

export type FlightPage = {
  flights: Flight[];
  totalCount: number;
};

export type FlightFilters = {
  search: string;
  departure: string[];
  arrival: string[];
  captain: string[];
  status: string[];
  scheduled: DayRange;
};

export type FlightListQuery = FlightFilters & {
  order: ListOrder;
  isGrouped: boolean;
};

export const NO_CAPTAIN = "none";

export enum FlightFlag {
  Emergency = "emergency",
  Diverted = "diverted",
  Delayed = "delayed",
}
