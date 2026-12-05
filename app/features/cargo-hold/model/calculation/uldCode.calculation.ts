import type { UldBase, UldContour, UldType } from "~/features/cargo-hold/model/cargoHold.model";
import { parseUldCode } from "~/features/cargo-hold/model/mapper/uldCode.mapper";

export function isRefrigeratedType(type: UldType): boolean {
  return parseUldCode(type)?.refrigerated === true;
}

export function baseOfType(type: UldType): UldBase | null {
  return parseUldCode(type)?.base ?? null;
}

export function contourOfType(type: UldType): UldContour | null {
  return parseUldCode(type)?.contour ?? null;
}
