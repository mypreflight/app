import { centerOf } from "~/features/airport/model/calculation/areaCenter.calculation";
import type { DeicingPad, MappedApron } from "~/features/airport/model/deicingPad.model";

const DEICING_AEROWAY = "deicing_pad";
const DEICING_WORDS =
  /\bde[-\s]?ic(e|ing)\b|enteisung|odladzani|odl\u0105dzani|odmra\u017cani|d[\u00e9e]givrage|deshielo|sghiacciamento|\bavisn?ing\b|j\u00e4\u00e4npoisto/i;
const UNNAMED_PAD = "De-icing";

export function detectDeicingPads(aprons: MappedApron[]): DeicingPad[] {
  return aprons
    .filter(({ aeroway, texts }) => aeroway === DEICING_AEROWAY || texts.some((text) => DEICING_WORDS.test(text)))
    .map(({ id, ref, path }) => ({ id, name: ref ?? UNNAMED_PAD, path, center: centerOf(path) }));
}
