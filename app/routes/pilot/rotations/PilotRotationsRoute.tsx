import React, { useMemo } from "react";
import { FaArrowsSpin } from "react-icons/fa6";
import { useCurrentFlight } from "~/features/flight/hooks/useCurrentFlight";
import { PilotRotationsLoader } from "~/features/rotation/components/PilotRotationsLoader";
import { PilotRotationsOverview } from "~/features/rotation/components/PilotRotationsOverview";
import { useAssignedRotations } from "~/features/rotation/hooks/useAssignedRotations";
import { useFlownLegs } from "~/features/rotation/hooks/useFlownLegs";
import { useRotationOperators } from "~/features/rotation/hooks/useRotationOperators";
import { useNow } from "~/shared/hooks/useNow";
import { usePageTitle } from "~/shared/hooks/usePageTitle";
import { MINUTE_MS } from "~/shared/lib/time";
import { TilePlaceholder } from "~/shared/ui/Layout/TilePlaceholder";
import { PageHeader } from "~/shared/ui/Shell/PageHeader";

export default function PilotRotationsRoute() {
  const { active, completed, loading } = useAssignedRotations();
  const { flown, status } = useFlownLegs();
  const { currentFlight } = useCurrentFlight();
  const now = useNow(MINUTE_MS);
  const released = useMemo(() => [...active, ...completed], [active, completed]);
  const operators = useRotationOperators(released);
  usePageTitle("Rotations");

  return (
    <>
      <PageHeader title="Rotations" />
      {loading || status === "loading" ? (
        <PilotRotationsLoader />
      ) : released.length === 0 ? (
        <TilePlaceholder
          icon={FaArrowsSpin}
          hint="Rotations assigned to you will appear here once operations releases one."
        />
      ) : (
        <PilotRotationsOverview
          active={active}
          completed={completed}
          flown={flown}
          inProgress={currentFlight}
          operators={operators}
          now={now}
        />
      )}
    </>
  );
}
