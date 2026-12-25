import { number, type ObjectSchema, object, string, type TestContext } from "yup";
import type { CreateAirportFormData, ImportAirportFormData } from "~/features/airport/form";
import { AerodromeType, Continent, DataQuality } from "~/features/airport/model/airport.model";
import { parsePassengerCount } from "~/features/airport/model/mapper/passengerCount.mapper";
import { polygonSchema } from "~/shared/validator/coordinates.schema";

const timezoneSchema = string().test("is-valid-timezone", "Invalid timezone", (value) => {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return true;
  } catch {
    return false;
  }
});

const MOST_PASSENGERS = 1_000_000_000;
const FIRST_PASSENGER_YEAR = 1950;

/** The count, its year and its source are stored together or not at all. Formik hands an empty field over as undefined. */
function isLeftOut({ parent }: TestContext): boolean {
  return [parent.passengerCount, parent.passengerYear, parent.passengerSource].every((value) => !value?.trim());
}

const passengerCountSchema = string()
  .default("")
  .test("count-given", "Enter the count, or clear its year and source", (value, context) => {
    return isLeftOut(context) || value.trim() !== "";
  })
  .test("whole-number", "Enter a whole number, such as 63,100,559", (value) => {
    return value.trim() === "" || parsePassengerCount(value) !== null;
  })
  .test("possible-count", "Must be at most 1,000,000,000", (value) => {
    return (parsePassengerCount(value) ?? 0) <= MOST_PASSENGERS;
  });

const passengerYearSchema = string()
  .default("")
  .test("year-given", "Enter the year of the count", (value, context) => isLeftOut(context) || value.trim() !== "")
  .test("possible-year", "Enter a year from 1950 to this one", (value) => {
    const year = value.trim();
    return (
      year === "" ||
      (/^\d{4}$/.test(year) && Number(year) >= FIRST_PASSENGER_YEAR && Number(year) <= new Date().getUTCFullYear())
    );
  });

const passengerSourceSchema = string()
  .default("")
  .max(100, "Must be at most 100 characters")
  .test("source-given", "Enter who published the count", (value, context) => {
    return isLeftOut(context) || value.trim() !== "";
  });

export const createAirportSchema: ObjectSchema<CreateAirportFormData> = object().shape({
  iataCode: string()
    .required("IATA code is required")
    .matches(/^[A-Z]{3}$/, "IATA code must be exactly 3 uppercase letters"),
  icaoCode: string()
    .required("ICAO code is required")
    .matches(/^[A-Z0-9]{4}$/, "ICAO code must be exactly 4 characters"),
  name: string()
    .required("Airport name is required")
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must be at most 100 characters"),
  city: string()
    .required("City is required")
    .min(2, "City must be at least 2 characters")
    .max(100, "City must be at most 100 characters"),
  country: string()
    .required("Country is required")
    .matches(/^[A-Z]{2}$/, "Country must be a two-letter ISO 3166-1 alpha-2 code"),
  longitude: number().required("Longitude is required").min(-180).max(180),
  latitude: number().required("Latitude is required").min(-90).max(90),
  continent: string().required("Continent is required").oneOf(Object.values(Continent)),
  dataQuality: string().required("Data quality is required").oneOf(Object.values(DataQuality)),
  aerodromeType: string()
    .default("")
    .oneOf(["" as const, ...Object.values(AerodromeType)]),
  passengerCount: passengerCountSchema,
  passengerYear: passengerYearSchema,
  passengerSource: passengerSourceSchema,
  timezone: timezoneSchema.required(),
  shape: polygonSchema,
});

export const importAirportSchema: ObjectSchema<ImportAirportFormData> = object().shape({
  iataCode: string()
    .trim()
    .required("IATA code is required")
    .matches(/^[A-Za-z]{3}$/, "IATA code must be three letters"),
});
