import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useOnCurrentFlightChange } from "~/features/flight/hooks/useOnCurrentFlightChange";
import { type Rotation, RotationStatus } from "~/features/rotation/model/rotation.model";
import { useApi } from "~/shared/api/useApi";

type AssignedRotations = {
  active: Rotation[];
  completed: Rotation[];
  loading: boolean;
  refresh: () => void;
};

export function useAssignedRotations(enabled = true): AssignedRotations {
  const { rotationService } = useApi();
  const [rotations, setRotations] = useState<Rotation[]>([]);
  const [loading, setLoading] = useState(enabled);
  const pending = useRef<Promise<void> | null>(null);

  const load = useCallback(
    (silent = false) => {
      if (!enabled) {
        return Promise.resolve();
      }
      if (pending.current !== null) {
        return pending.current;
      }
      if (!silent) {
        setLoading(true);
      }
      pending.current = rotationService
        .fetchMine()
        .then(setRotations)
        .catch((error) => {
          console.error("Cannot fetch assigned rotations", error);
          setRotations([]);
        })
        .finally(() => {
          pending.current = null;
          setLoading(false);
        });

      return pending.current;
    },
    [enabled, rotationService],
  );

  useEffect(() => {
    load();
  }, [load]);

  const refresh = useCallback(() => {
    load(true);
  }, [load]);

  useOnCurrentFlightChange(refresh);

  return useMemo(() => {
    const released = rotations.filter((rotation) => rotation.status !== RotationStatus.Draft);
    return {
      active: released.filter((rotation) => rotation.isActive),
      completed: released.filter((rotation) => rotation.isFinished || rotation.isCanceled),
      loading,
      refresh,
    };
  }, [rotations, loading, refresh]);
}
