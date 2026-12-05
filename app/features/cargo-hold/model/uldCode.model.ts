import type { UldBase, UldContour } from "~/features/cargo-hold/model/cargoHold.model";

export type UldCode = {
  family: string;
  base: UldBase;
  contour: UldContour;
  refrigerated: boolean;
};
