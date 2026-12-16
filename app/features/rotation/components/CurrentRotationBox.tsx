import React from "react";
import { useCurrentFlight } from "~/features/flight/hooks/useCurrentFlight";
import { CurrentRotationLegStrip } from "~/features/rotation/components/CurrentRotationLegStrip";
import type { Rotation } from "~/features/rotation/model/rotation.model";
import { TintedCard, TintedCardOpener } from "~/shared/ui/Layout/TintedCard";

type Props = {
  rotation: Rotation;
};

export function CurrentRotationBox({ rotation }: Props) {
  const { currentFlight } = useCurrentFlight();
  const activeLeg = rotation.activeLeg(currentFlight?.id ?? null);

  return (
    <TintedCard
      title="Current rotation"
      opener={<TintedCardOpener to={`/rotations/${rotation.id}`}>Rotation details</TintedCardOpener>}
    >
      <h3 className="break-words text-base font-bold text-gray-900 dark:text-white">{rotation.name}</h3>

      <CurrentRotationLegStrip
        rotation={rotation}
        activeLegId={activeLeg?.id ?? null}
        currentFlightId={currentFlight?.id ?? null}
      />
    </TintedCard>
  );
}
