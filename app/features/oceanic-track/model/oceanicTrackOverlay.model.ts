import type { FlightDataDisplay } from "~/app-state/useMapSettings";
import type { OceanicTrackSystem } from "~/features/oceanic-track/model/oceanicTrack.model";

export const OCEANIC_TRACK_LINES_SOURCE = "oceanic-track-lines";

export const OCEANIC_TRACK_FIXES_SOURCE = "oceanic-track-fixes";

export const OCEANIC_TRACK_ARROWS_SOURCE = "oceanic-track-arrows";

export type OceanicTrackDisplays = Record<OceanicTrackSystem, FlightDataDisplay>;
