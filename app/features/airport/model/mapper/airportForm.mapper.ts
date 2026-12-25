import type { CreateAirportFormData } from "~/features/airport/form";
import type { ManagedAirport } from "~/features/airport/model/airport.model";
import { formatPassengerCount, parsePassengerCount } from "~/features/airport/model/mapper/passengerCount.mapper";
import type { CreateAirportRequest } from "~/features/airport/request";

type PassengerFields = Pick<CreateAirportFormData, "passengerCount" | "passengerYear" | "passengerSource">;

function annualPassengersFrom({
  passengerCount,
  passengerYear,
  passengerSource,
}: PassengerFields): ManagedAirport["annualPassengers"] {
  const count = parsePassengerCount(passengerCount);

  return count === null ? null : { count, year: Number(passengerYear), source: passengerSource.trim() };
}

export function formDataToApiFormat(input: CreateAirportFormData): CreateAirportRequest {
  return {
    icaoCode: input.icaoCode.trim().toUpperCase(),
    iataCode: input.iataCode.trim().toUpperCase(),
    name: input.name.trim(),
    city: input.city.trim(),
    country: input.country.trim().toUpperCase(),
    timezone: input.timezone.trim(),
    continent: input.continent,
    dataQuality: input.dataQuality,
    aerodromeType: input.aerodromeType === "" ? null : input.aerodromeType,
    annualPassengers: annualPassengersFrom(input),
    location: {
      latitude: Number(input.latitude),
      longitude: Number(input.longitude),
    },
    shape: input.shape && input.shape.length > 0 ? input.shape : null,
  };
}

export function airportToFormData(input: ManagedAirport): CreateAirportFormData {
  return {
    icaoCode: input.icaoCode,
    iataCode: input.iataCode,
    name: input.name,
    city: input.city.name,
    country: input.country.code,
    timezone: input.timezone,
    continent: input.continent,
    dataQuality: input.dataQuality,
    aerodromeType: input.aerodromeType ?? "",
    passengerCount: input.annualPassengers ? formatPassengerCount(input.annualPassengers.count) : "",
    passengerYear: input.annualPassengers ? String(input.annualPassengers.year) : "",
    passengerSource: input.annualPassengers?.source ?? "",
    latitude: input.location.latitude,
    longitude: input.location.longitude,
    shape: input.shape ?? null,
  };
}
