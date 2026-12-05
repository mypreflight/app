import type { IconType } from "react-icons";
import type { HoldPosition } from "~/features/cargo-hold/model/cargoHold.model";

export type PositionMarker = {
  key: string;
  label: string;
  icon: IconType;
};

export type DetailRow = {
  label: string;
  value: string;
};

export type PositionAppearance = {
  fill: string;
  description: string;
  markers?: PositionMarker[];
  detail?: DetailRow[];
};

export type LegendEntry = {
  key: string;
  fill: string;
  label: string;
};

export type HoldReading = {
  key: string;
  label: string;
  appearanceOf: (position: HoldPosition) => PositionAppearance;
  legendFor: (positions: HoldPosition[]) => LegendEntry[];
  note?: string | null;
};
