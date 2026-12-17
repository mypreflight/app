import { useEffect, useState } from "react";
import type { ParkingPosition } from "~/features/parking-position/model/parkingPosition.model";
import { useApi } from "~/shared/api/useApi";

type LoadedPosition = {
  id: string;
  position: ParkingPosition;
};

export function useParkingPosition(airportId: string | null, parkingPositionId: string | null): ParkingPosition | null {
  const { parkingPositionService } = useApi();
  const [loaded, setLoaded] = useState<LoadedPosition | null>(null);

  useEffect(() => {
    if (airportId === null || parkingPositionId === null) return;

    let cancelled = false;
    parkingPositionService
      .fetchById(airportId, parkingPositionId)
      .then((position) => !cancelled && setLoaded({ id: parkingPositionId, position }))
      .catch((err) => console.error("Cannot fetch the parking position", err));

    return () => {
      cancelled = true;
    };
  }, [parkingPositionService, airportId, parkingPositionId]);

  return loaded !== null && loaded.id === parkingPositionId ? loaded.position : null;
}
