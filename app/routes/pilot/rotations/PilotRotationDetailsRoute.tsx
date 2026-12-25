import type { Route } from ".react-router/types/app/routes/pilot/rotations/+types/PilotRotationDetailsRoute";
import React from "react";
import { useLoaderData } from "react-router";
import { useAuth } from "~/app-state/useAuth";
import { AirportService } from "~/features/airport/service";
import { useCurrentFlight } from "~/features/flight/hooks/useCurrentFlight";
import { FlightService } from "~/features/flight/service";
import { OperatorService } from "~/features/operator/service";
import { PilotRotationDetails } from "~/features/rotation/components/PilotRotationDetails";
import { PilotRotationsLoader } from "~/features/rotation/components/PilotRotationsLoader";
import { PilotRotationUnavailable } from "~/features/rotation/components/PilotRotationUnavailable";
import { useFlownLegs } from "~/features/rotation/hooks/useFlownLegs";
import { RotationService } from "~/features/rotation/service";
import { useNow } from "~/shared/hooks/useNow";
import { usePageTitle } from "~/shared/hooks/usePageTitle";
import { MINUTE_MS } from "~/shared/lib/time";
import { PageHeader } from "~/shared/ui/Shell/PageHeader";

export async function clientLoader({ params }: Route.ClientLoaderArgs) {
  const rotation = await new RotationService().fetchById(params.rotationId).catch(() => null);

  if (!rotation) {
    return { rotation: null, airports: [], operator: null, history: null };
  }

  const [airports, operator, history] = await Promise.all([
    new AirportService().fetchMarkers(),
    new OperatorService().fetchById(rotation.operatorId).catch(() => null),
    new FlightService().fetchMyHistory().catch(() => null),
  ]);

  return { rotation, airports, operator, history };
}

export default function PilotRotationDetailsRoute() {
  const { rotation, airports, operator, history } = useLoaderData<typeof clientLoader>();
  const { user } = useAuth();
  const { flown, status } = useFlownLegs(history);
  const { currentFlight } = useCurrentFlight();
  const now = useNow(MINUTE_MS);
  usePageTitle(rotation?.name ?? "Rotation");

  if (!rotation) {
    return <PilotRotationUnavailable hint="This rotation could not be found." />;
  }

  if (user && rotation.pilotId !== user.id) {
    return <PilotRotationUnavailable hint="This rotation is not assigned to you." />;
  }

  if (rotation.isDraft) {
    return (
      <PilotRotationUnavailable hint="This rotation is still being planned and has not been released to you yet." />
    );
  }

  if (status === "loading") {
    return (
      <>
        <PageHeader crumbs={[{ label: "Rotations", to: "/rotations" }, { label: rotation.name }]} />
        <PilotRotationsLoader />
      </>
    );
  }

  return (
    <PilotRotationDetails
      rotation={rotation}
      airports={airports}
      operator={operator}
      flown={flown}
      inProgress={currentFlight}
      now={now}
    />
  );
}
