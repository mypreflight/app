import { useEffect, useState } from "react";
import { useApi } from "~/shared/api/useApi";

type RotationPilot = {
  pilotId: string | null;
  loading: boolean;
};

type FoundPilot = {
  flightId: string;
  pilotId: string | null;
};

// The pilot of the operator's rotation that flies this flight, if any: the captain a leg's flight is released to
// unless Operations name another. The API checks a leg's captain only when a released flight is attached to it,
// never at release. Looked up once per flight, the first time it is asked for, and loading until then, so a
// dialog waiting on it opens once.
export function useRotationPilot(operatorId: string, flightId: string, enabled: boolean): RotationPilot {
  const { rotationService } = useApi();
  const [found, setFound] = useState<FoundPilot | null>(null);
  const settled = found?.flightId === flightId;

  useEffect(() => {
    if (!enabled || settled) {
      return;
    }

    let active = true;
    rotationService
      .listForOperator(operatorId)
      .then((rotations) => {
        const rotation = rotations.find((candidate) => candidate.containsFlight(flightId));
        if (active) setFound({ flightId, pilotId: rotation?.pilotId ?? null });
      })
      .catch((error) => {
        console.error("Cannot find the rotation that flies this flight", error);
        if (active) setFound({ flightId, pilotId: null });
      });

    return () => {
      active = false;
    };
  }, [enabled, settled, operatorId, flightId, rotationService]);

  return { pilotId: settled ? found.pilotId : null, loading: enabled && !settled };
}
