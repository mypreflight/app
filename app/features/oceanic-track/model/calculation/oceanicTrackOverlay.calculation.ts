import type { OceanicTrackDisplays } from "~/features/oceanic-track/model/oceanicTrackOverlay.model";

export function showsOceanicTracks(displays: OceanicTrackDisplays): boolean {
  return Object.values(displays).some((display) => display !== "hide");
}
