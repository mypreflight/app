import {
  type AirportWeatherReport,
  WeatherInformationType,
  type WeatherSource,
} from "~/features/airport/model/airport.model";
import type { Wind } from "~/features/airport/model/wind.model";

const METAR_WIND = /\b(\d{3}|VRB)(\d{2,3})(?:G\d{2,3})?(KT|MPS|KMH)\b/;

const TO_KNOTS: Record<string, number> = {
  KT: 1,
  MPS: 1.943844,
  KMH: 0.539957,
};

export function metarWind(reports: AirportWeatherReport[], preferred: WeatherSource): Wind | null {
  const metars = reports.filter((report) => report.informationType === WeatherInformationType.Metar);
  const metar = metars.find((report) => report.source === preferred) ?? metars[0];
  const match = metar?.content.toUpperCase().match(METAR_WIND);

  if (!match) {
    return null;
  }

  return {
    direction: match[1] === "VRB" ? null : Number(match[1]),
    speed: Math.round(Number(match[2]) * TO_KNOTS[match[3]]),
  };
}
