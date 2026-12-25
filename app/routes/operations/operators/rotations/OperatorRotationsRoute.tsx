import type { Route } from ".react-router/types/app/routes/operations/operators/rotations/+types/OperatorRotationsRoute";
import { Button } from "flowbite-react";
import React, { useState } from "react";
import { FaCircleInfo } from "react-icons/fa6";
import { HiPlus } from "react-icons/hi";
import { useLoaderData } from "react-router";
import { RotationModal } from "~/features/rotation/components/RotationModal";
import { RotationTable } from "~/features/rotation/components/Table/RotationTable";
import { ROTATION_FILTERS } from "~/features/rotation/model/calculation/rotationTable.calculation";
import { RotationService } from "~/features/rotation/service";
import { UserService } from "~/features/user/service";
import { paramsOf, revalidatesBeyond } from "~/shared/lib/tableFilters";
import { EmptyStateIcon } from "~/shared/ui/Table/LoadingStates/EmptyStateIcon";
import { EmptyStateText } from "~/shared/ui/Table/LoadingStates/EmptyStateText";
import { TableEmptyState } from "~/shared/ui/Table/LoadingStates/TableEmptyState";

export async function clientLoader({ params }: Route.ClientLoaderArgs) {
  const rotations = await new RotationService().listForOperator(params.operatorId);

  const userService = new UserService();
  const uniquePilotIds = [...new Set(rotations.map((rotation) => rotation.pilotId))];
  const pilots = await Promise.all(uniquePilotIds.map((id) => userService.fetchUserById(id).catch(() => null)));

  const pilotNames: Record<string, string> = {};
  pilots.forEach((pilot, index) => {
    if (pilot) {
      pilotNames[uniquePilotIds[index]] = pilot.name;
    }
  });

  return { rotations, pilotNames, operatorId: params.operatorId };
}

export const shouldRevalidate = revalidatesBeyond(paramsOf(ROTATION_FILTERS));

export default function OperatorRotationsRoute() {
  const { rotations, pilotNames, operatorId } = useLoaderData<typeof clientLoader>();
  const [creating, setCreating] = useState(false);

  return (
    <>
      {rotations.length === 0 ? (
        <TableEmptyState>
          <EmptyStateIcon icon={FaCircleInfo} color="blue" />
          <EmptyStateText
            title="No rotations yet"
            paragraph="Create a rotation to string several flights together for one pilot."
          />
          <Button className="mx-auto w-fit space-x-1.5" color="indigo" onClick={() => setCreating(true)}>
            <HiPlus aria-hidden={true} />
            <span>Create rotation</span>
          </Button>
        </TableEmptyState>
      ) : (
        <RotationTable
          operatorId={operatorId}
          rotations={rotations}
          pilotNames={pilotNames}
          onCreate={() => setCreating(true)}
        />
      )}

      {creating && <RotationModal operatorId={operatorId} onClose={() => setCreating(false)} />}
    </>
  );
}
