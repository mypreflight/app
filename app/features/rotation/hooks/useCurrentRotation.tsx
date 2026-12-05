import { useMemo } from "react";
import { useAssignedRotations } from "~/features/rotation/hooks/useAssignedRotations";
import { type Rotation, RotationStatus } from "~/features/rotation/model/rotation.model";

type CurrentRotation = {
  rotation: Rotation | null;
  active: Rotation[];
  loading: boolean;
};

function firstLegStart(rotation: Rotation): number {
  return rotation.firstLeg?.offBlockTime.getTime() ?? Number.POSITIVE_INFINITY;
}

export function useCurrentRotation(): CurrentRotation {
  const { active, loading } = useAssignedRotations();

  const rotation = useMemo(() => {
    const inProgress = active.filter((candidate) => candidate.status === RotationStatus.InProgress);
    const candidates = inProgress.length > 0 ? inProgress : active;
    return [...candidates].sort((a, b) => firstLegStart(a) - firstLegStart(b))[0] ?? null;
  }, [active]);

  return { rotation, active, loading };
}
