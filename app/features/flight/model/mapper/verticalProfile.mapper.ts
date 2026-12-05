import { altitudeParts, altitudeText } from "~/shared/lib/altitude";

export function formatFlightLevel(altitude: number): string {
  return altitudeText(altitudeParts(altitude, "flightLevel"));
}
