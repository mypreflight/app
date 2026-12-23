import type { RunwayFrame, TracePoint } from "~/features/debrief/model/debrief.model";
import type { StandAircraft } from "~/features/parking-position/model/standAircraft.model";
import type { SkyPhase } from "~/shared/lib/skyPhase";

export enum ReplayCamera {
  Behind = "behind",
  Side = "side",
  Front = "front",
  Above = "above",
}

export type CameraAngle = {
  azimuth: number;
  elevation: number;
  reach: number;
};

export const CAMERA_ANGLES: Record<ReplayCamera, CameraAngle> = {
  [ReplayCamera.Behind]: { azimuth: 20, elevation: 10, reach: 2.1 },
  [ReplayCamera.Side]: { azimuth: 90, elevation: 8, reach: 2.5 },
  [ReplayCamera.Front]: { azimuth: 156, elevation: 7, reach: 2 },
  [ReplayCamera.Above]: { azimuth: 0, elevation: 80, reach: 3.2 },
};

export type ReplayPose = {
  along: number;
  up: number;
  right: number;
  pitch: number;
  bank: number;
  yaw: number;
};

export type ReplayWorld = {
  frame: RunwayFrame;
  points: TracePoint[];
  keyAt: number;
  aircraft: StandAircraft;
  finUrl: string | null;
  sky: SkyPhase;
};

export type PlanOutline = readonly [number, number][];

export type FlatPaint = readonly [along: number, right: number][];
