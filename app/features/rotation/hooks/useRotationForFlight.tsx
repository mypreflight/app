import { useMemo } from "react";
import { useAssignedRotations } from "~/features/rotation/hooks/useAssignedRotations";
import { type Rotation, RotationStatus } from "~/features/rotation/model/rotation.model";

export function useRotationForFlight(flightId: string | null): Rotation | null {
  const { active } = useAssignedRotations();

  return useMemo(() => {
    if (!flightId) {
      return null;
    }
    return (
      active.find((rotation) => rotation.status === RotationStatus.InProgress && rotation.containsFlight(flightId)) ??
      null
    );
  }, [active, flightId]);
}
