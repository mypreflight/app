import { isCoordinates } from "~/features/change-request/model/calculation/changeRequestGeometry.calculation";
import type { Coordinates } from "~/shared/models/coordinates";

export function pointOf(value: unknown): Coordinates | null {
  return isCoordinates(value) ? value : null;
}

export function polygonOf(value: unknown): Coordinates[] | null {
  return Array.isArray(value) && value.length > 0 && value.every(isCoordinates) ? value : null;
}
