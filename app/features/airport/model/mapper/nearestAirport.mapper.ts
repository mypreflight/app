import type { NearestAnchor } from "~/features/airport/model/nearestAirport.model";

function degreesAndMinutes(value: number, degreeDigits: number, positive: string, negative: string): string {
  const totalMinutes = Math.round(Math.abs(value) * 60);
  const degrees = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes - degrees * 60;

  return `${String(degrees).padStart(degreeDigits, "0")}°${String(minutes).padStart(2, "0")}′${value >= 0 ? positive : negative}`;
}

export function anchorPosition(anchor: NearestAnchor): string {
  return `${degreesAndMinutes(anchor.point.latitude, 2, "N", "S")} ${degreesAndMinutes(anchor.point.longitude, 3, "E", "W")}`;
}

export function nearestSource(anchor: NearestAnchor): string {
  return anchor.airport
    ? `from ${anchor.airport.iataCode}, where you are`
    : `from the aircraft, ${anchorPosition(anchor)}`;
}
