import { UldBase, UldContour } from "~/features/cargo-hold/model/cargoHold.model";
import type { UldCode } from "~/features/cargo-hold/model/uldCode.model";

const REFRIGERATED_FAMILY = "R";

const bases = new Set<string>(Object.values(UldBase));

const contours = new Set<string>(Object.values(UldContour));

export function parseUldCode(code: string): UldCode | null {
  if (code.length < 3) {
    return null;
  }

  const family = code.charAt(0);
  const base = code.charAt(1);
  const contour = code.charAt(2);

  if (!bases.has(base) || !contours.has(contour)) {
    return null;
  }

  return {
    family,
    base: base as UldBase,
    contour: contour as UldContour,
    refrigerated: family === REFRIGERATED_FAMILY,
  };
}
