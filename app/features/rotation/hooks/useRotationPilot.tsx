import { useEffect, useState } from "react";
import { useApi } from "~/shared/api/useApi";

type RotationPilot = {
  pilotId: string | null;
  loading: boolean;
};

// The pilot of the operator's rotation that flies this flight, if any: the captain Operations release a leg's
// flight to, since the API refuses a leg's flight released to anyone else.
export function useRotationPilot(operatorId: string, flightId: string, enabled: boolean): RotationPilot {
  const { rotationService } = useApi();
  const [pilotId, setPilotId] = useState<string | null>(null);
  const [loading, setLoading] = useState(enabled);

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    rotationService
      .listForOperator(operatorId)
      .then((rotations) => {
        if (active) setPilotId(rotations.find((rotation) => rotation.containsFlight(flightId))?.pilotId ?? null);
      })
      .catch((error) => {
        console.error("Cannot find the rotation that flies this flight", error);
        if (active) setPilotId(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [enabled, operatorId, flightId, rotationService]);

  return { pilotId, loading };
}
