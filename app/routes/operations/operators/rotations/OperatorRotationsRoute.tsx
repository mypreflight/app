import type { Route } from ".react-router/types/app/routes/operations/operators/rotations/+types/OperatorRotationsRoute";
import React, { useState } from "react";
import { useLoaderData } from "react-router";
import { RotationModal } from "~/features/rotation/components/RotationModal";
import { RotationTable } from "~/features/rotation/components/Table/RotationTable";
import { ROTATION_FILTERS } from "~/features/rotation/model/calculation/rotationTable.calculation";
import { RotationService } from "~/features/rotation/service";
import { UserService } from "~/features/user/service";
import { paramsOf, revalidatesBeyond } from "~/shared/lib/tableFilters";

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
      <RotationTable
        operatorId={operatorId}
        rotations={rotations}
        pilotNames={pilotNames}
        onCreate={() => setCreating(true)}
      />

      {creating && <RotationModal operatorId={operatorId} onClose={() => setCreating(false)} />}
    </>
  );
}
