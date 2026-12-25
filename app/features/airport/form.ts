import { translateAerodromeType } from "~/features/airport/i18n";
import { AerodromeType, Continent, DataQuality } from "~/features/airport/model/airport.model";
import type { Coordinates } from "~/shared/models/coordinates";

export type CreateAirportFormData = {
  icaoCode: string;
  iataCode: string;
  name: string;
  city: string;
  country: string;
  timezone: string;
  continent: Continent;
  dataQuality: DataQuality;
  aerodromeType: AerodromeType | "";
  passengerCount: string;
  passengerYear: string;
  passengerSource: string;
  latitude: number;
  longitude: number;
  shape: Coordinates[] | null;
};

/** A new airport has no type and no passenger count until Operations give it one. */
export const NO_SIGNIFICANCE: Pick<
  CreateAirportFormData,
  "aerodromeType" | "passengerCount" | "passengerYear" | "passengerSource"
> = {
  aerodromeType: "",
  passengerCount: "",
  passengerYear: "",
  passengerSource: "",
};

export function initCreateAirportData(): CreateAirportFormData {
  return {
    icaoCode: "",
    iataCode: "",
    name: "",
    city: "",
    country: "",
    timezone: "",
    continent: Continent.Europe,
    dataQuality: DataQuality.Low,
    ...NO_SIGNIFICANCE,
    latitude: 0,
    longitude: 0,
    shape: null,
  };
}

export type ImportAirportFormData = {
  iataCode: string;
};

export function initImportAirportData(): ImportAirportFormData {
  return { iataCode: "" };
}

export const dataQualityOptions = [
  { label: "Low", value: DataQuality.Low },
  { label: "High", value: DataQuality.High },
  { label: "Flagship", value: DataQuality.Flagship },
];

export const aerodromeTypeOptions = [
  { label: "Not set", value: "" },
  ...Object.values(AerodromeType).map((type) => ({ label: translateAerodromeType(type), value: type })),
];
