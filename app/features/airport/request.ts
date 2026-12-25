import type { Airport, ManagedAirport } from "~/features/airport/model/airport.model";
import type { Coordinates } from "~/shared/models/coordinates";

export type CreateAirportRequest = Omit<Airport, "id" | "shape" | "city" | "country"> &
  Pick<ManagedAirport, "aerodromeType" | "annualPassengers"> & {
    city: string;
    country: string;
    shape?: Coordinates[] | null;
  };
export type EditAirportRequest = CreateAirportRequest;
export type GetAirportResponse = ManagedAirport;
export type ImportAirportRequest = Pick<Airport, "iataCode">;
