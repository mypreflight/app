import { type Rotation, RotationStatus } from "~/features/rotation/model/rotation.model";

function isUnderway(rotation: Rotation): boolean {
  return rotation.status === RotationStatus.InProgress;
}

function firstOffBlock(rotation: Rotation): number {
  return rotation.firstLeg?.offBlockTime.getTime() ?? 0;
}

export function activeFirst(rotations: Rotation[]): Rotation[] {
  return [...rotations].sort(
    (a, b) => Number(isUnderway(b)) - Number(isUnderway(a)) || firstOffBlock(a) - firstOffBlock(b),
  );
}

export function latestFirst(rotations: Rotation[]): Rotation[] {
  return [...rotations].sort((a, b) => firstOffBlock(b) - firstOffBlock(a));
}
