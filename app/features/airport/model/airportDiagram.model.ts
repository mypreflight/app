import type { Runway } from "~/features/runway/model/runway.model";
import type { Coordinates } from "~/shared/models/coordinates";

export enum DiagramSize {
  Card = "card",
  Tile = "tile",
  Badge = "badge",
  Row = "row",
}

export type DiagramFrame = {
  width: number;
  height: number;
  padding: number;
  corner: number;
  tolerance: number;
  runwayWidth: number;
  markings: boolean;
};

export const DIAGRAM_FRAMES: Record<DiagramSize, DiagramFrame> = {
  [DiagramSize.Card]: {
    width: 220,
    height: 150,
    padding: 14,
    corner: 3,
    tolerance: 0.7,
    runwayWidth: 4.4,
    markings: true,
  },
  [DiagramSize.Tile]: {
    width: 240,
    height: 120,
    padding: 14,
    corner: 2.5,
    tolerance: 0.7,
    runwayWidth: 3.9,
    markings: true,
  },
  [DiagramSize.Badge]: {
    width: 48,
    height: 48,
    padding: 6,
    corner: 1.5,
    tolerance: 0.5,
    runwayWidth: 1.5,
    markings: false,
  },
  [DiagramSize.Row]: {
    width: 38,
    height: 38,
    padding: 5,
    corner: 1.2,
    tolerance: 0.5,
    runwayWidth: 1.25,
    markings: false,
  },
};

export type DiagramRunway = Pick<
  Runway,
  "designator" | "length" | "width" | "displace" | "trueHeading" | "magneticHeading" | "surfaceType" | "coordinates"
>;

export type DiagramAirport = {
  shape: Coordinates[] | null;
  runways: DiagramRunway[];
};

export type AirportDiagramLayers = {
  field: string;
  asphalt: string;
  concrete: string;
  unpaved: string;
  paint: string;
  chevrons: string;
  centrelines: string;
};
