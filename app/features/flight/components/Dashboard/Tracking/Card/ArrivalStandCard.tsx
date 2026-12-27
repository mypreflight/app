import { Button } from "flowbite-react";
import { useState } from "react";
import { LuArrowLeftRight } from "react-icons/lu";
import { twMerge } from "tailwind-merge";
import { SelectParkingPositionModal } from "~/features/flight/components/Modal/SelectParkingPositionModal";
import type { EndpointAssignments } from "~/features/flight/hooks/useEndpointAssignments";
import type { Flight } from "~/features/flight/model/flight.model";
import { TintedCard } from "~/shared/ui/Layout/TintedCard";
import { TINTED_FIGURE, TINTED_MUTED } from "~/shared/ui/Layout/tintedCardLayout";

type Props = {
  flight: Flight;
  assignments: EndpointAssignments;
  canChange: boolean;
  /** Settles once the stand is stored, or has failed and said so. */
  onAssign: (standId: string) => Promise<void>;
};

export function ArrivalStandCard({ flight, assignments, canChange, onAssign }: Props) {
  const [isChoosing, setIsChoosing] = useState(false);
  const stand = assignments.status === "ready" ? assignments.parkingPosition : null;
  const terminal = assignments.status === "ready" ? assignments.terminal : null;
  const word = flight.arrivalParkingPositionId === null ? "Assign" : "Change";

  return (
    <TintedCard
      title="Arrival stand"
      aside={
        canChange && (
          <Button
            color="alternative"
            size="xs"
            className="-my-1.5 self-center"
            aria-label={`${word} the arrival stand`}
            onClick={() => setIsChoosing(true)}
          >
            <LuArrowLeftRight aria-hidden={true} className="me-1.5 size-3.5" />
            {word}
          </Button>
        )
      }
    >
      {stand === null ? (
        <p className={twMerge(TINTED_MUTED, assignments.status === "loading" && "invisible")}>
          {assignments.status === "failed" ? "The stand could not be loaded." : "No stand assigned yet."}
        </p>
      ) : (
        <p>
          <span className={twMerge(TINTED_FIGURE, "text-3xl/9")}>{stand.name}</span>
          {terminal !== null && (
            <span className="ms-2.5 text-sm text-gray-700 dark:text-gray-300">{terminal.fullName}</span>
          )}
        </p>
      )}
      {canChange && <p className={TINTED_MUTED}>You can also select a stand in the map’s search.</p>}
      {isChoosing && canChange && (
        <SelectParkingPositionModal
          airport={flight.destinationAirport}
          currentSelectionId={flight.arrivalParkingPositionId}
          select={async (standId) => {
            await onAssign(standId);
            setIsChoosing(false);
          }}
          cancel={() => setIsChoosing(false)}
        />
      )}
    </TintedCard>
  );
}
