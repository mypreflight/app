import React from "react";
import type { Operator } from "~/features/operator/model/operator.model";
import { PilotActiveRotationCard } from "~/features/rotation/components/PilotActiveRotationCard";
import { PilotRotationRecord } from "~/features/rotation/components/PilotRotationRecord";
import { activeFirst, latestFirst } from "~/features/rotation/model/calculation/rotationOrder.calculation";
import { timeLegs } from "~/features/rotation/model/calculation/rotationTimeline.calculation";
import type { Rotation } from "~/features/rotation/model/rotation.model";
import type { FlownLegs, LegInProgress } from "~/features/rotation/model/rotationTimeline.model";

type Props = {
  active: Rotation[];
  completed: Rotation[];
  flown: FlownLegs;
  inProgress: LegInProgress | null;
  operators: ReadonlyMap<string, Operator>;
  now: Date;
};

export function PilotRotationsOverview({ active, completed, flown, inProgress, operators, now }: Props) {
  const recorded = latestFirst(completed).map((rotation) => ({
    rotation,
    legs: timeLegs(rotation, flown, inProgress),
    operator: operators.get(rotation.operatorId) ?? null,
  }));

  return (
    <div className="flex flex-col gap-6">
      {activeFirst(active).map((rotation, index) => (
        <PilotActiveRotationCard
          key={rotation.id}
          rotation={rotation}
          legs={timeLegs(rotation, flown, inProgress)}
          operator={operators.get(rotation.operatorId) ?? null}
          now={now}
          currentFlightId={inProgress?.id ?? null}
          sweep={index === 0}
        />
      ))}
      {recorded.length > 0 && <PilotRotationRecord rotations={recorded} now={now} />}
    </div>
  );
}
