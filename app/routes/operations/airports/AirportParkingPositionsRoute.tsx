import React, { useState } from "react";
import { Outlet, useRevalidator } from "react-router";
import { useToast } from "~/app-state/useToast";
import { useAirportManagement } from "~/features/airport/components/Management/airportManagementContext";
import type { ParkingPosition } from "~/features/parking-position";
import { ParkingPositionListEmptyState } from "~/features/parking-position/components/ParkingPositionListEmptyState";
import { RemoveParkingPositionModal } from "~/features/parking-position/components/RemoveParkingPositionModal";
import { StandTable } from "~/features/parking-position/components/Table/StandTable";
import { standName } from "~/features/parking-position/model/mapper/standName.mapper";
import { useApi } from "~/shared/api/useApi";

export default function AirportParkingPositionsRoute() {
  const context = useAirportManagement();
  const { airport, parkingPositions, terminals } = context;
  const [pendingRemove, setPendingRemove] = useState<ParkingPosition | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);
  const { parkingPositionService } = useApi();
  const { error, success } = useToast();
  const revalidator = useRevalidator();

  const handleRemove = async (parkingPosition: ParkingPosition) => {
    setIsRemoving(true);
    try {
      await parkingPositionService.remove(airport.id, parkingPosition.id);
      success(`Parking stand ${standName(parkingPosition.name)} removed.`);
      setPendingRemove(null);
      revalidator.revalidate();
    } catch {
      error("Failed to remove parking stand. Try again.");
    } finally {
      setIsRemoving(false);
    }
  };

  return (
    <>
      {parkingPositions.length > 0 ? (
        <StandTable airport={airport} stands={parkingPositions} terminals={terminals} onRemove={setPendingRemove} />
      ) : (
        <ParkingPositionListEmptyState airportId={airport.id} hasTerminals={terminals.length > 0} />
      )}

      {pendingRemove && (
        <RemoveParkingPositionModal
          parkingPosition={pendingRemove}
          remove={handleRemove}
          cancel={() => setPendingRemove(null)}
          isPending={isRemoving}
        />
      )}

      <Outlet context={context} />
    </>
  );
}
