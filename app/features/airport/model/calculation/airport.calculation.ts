import {
  AtisSource,
  Continent,
  DEFAULT_WEATHER_SOURCE,
  OsmResource,
  WeatherInformationType,
  WeatherSource,
} from "~/features/airport/model/airport.model";

export function allContinents(): Continent[] {
  return [
    Continent.Europe,
    Continent.NorthAmerica,
    Continent.SouthAmerica,
    Continent.Africa,
    Continent.Asia,
    Continent.Oceania,
    Continent.Antarctica,
  ];
}

export function allWeatherSources(): WeatherSource[] {
  return [WeatherSource.AviationWeatherGov, WeatherSource.SayIntentions];
}

export function resolveWeatherSource(source: WeatherSource | null | undefined): WeatherSource {
  return source && allWeatherSources().includes(source) ? source : DEFAULT_WEATHER_SOURCE;
}

export function allAtisSources(): AtisSource[] {
  return [AtisSource.SayIntentions, AtisSource.Real];
}

export function allWeatherInformationTypes(): WeatherInformationType[] {
  return [
    WeatherInformationType.Metar,
    WeatherInformationType.Taf,
    WeatherInformationType.Atis,
    WeatherInformationType.AtisDeparture,
    WeatherInformationType.AtisArrival,
  ];
}

export function allAtisInformationTypes(): WeatherInformationType[] {
  return [WeatherInformationType.Atis, WeatherInformationType.AtisDeparture, WeatherInformationType.AtisArrival];
}

export function allOsmResources(): OsmResource[] {
  return [
    OsmResource.Airport,
    OsmResource.Runway,
    OsmResource.Terminal,
    OsmResource.ParkingPosition,
    OsmResource.Gate,
    OsmResource.GroundDetail,
  ];
}
