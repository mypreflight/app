import type {
  GroundCorrection,
  GroundPosition,
  GroundSection,
} from "~/features/ground-detail/model/groundDetail.model";

export enum GroundShape {
  Point = "point",
  Line = "line",
  Area = "area",
}

export type GroundItem = {
  key: string;
  section: GroundSection;
  id: string;
  shape: GroundShape;
  label: string;
  detail: string | null;
  imported: GroundPosition[][] | null;
  lines: GroundPosition[][];
  correction: GroundCorrection | null;
};

export const CORRECTED_VIEW = "corrected";

export type GroundView = GroundSection | typeof CORRECTED_VIEW;
