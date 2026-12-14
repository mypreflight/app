import { Modal, ModalBody, ModalHeader } from "flowbite-react";
import React from "react";
import type { Flight, FlightLoadsheet } from "~/features/flight/model/flight.model";
import { ModalActions } from "~/shared/ui/Modal/ModalActions";

type Props = {
  flight: Flight;
  preliminary: FlightLoadsheet;
  pilotCheckedIn: boolean;
  regenerate: (flightId: string) => void;
  cancel: () => void;
};

export function RegeneratePreliminaryLoadsheetModal({
  flight,
  preliminary,
  pilotCheckedIn,
  regenerate,
  cancel,
}: Props) {
  const layout = flight.aircraft.cabinLayout?.id ?? null;

  return (
    <Modal show onClose={cancel}>
      <ModalHeader>Regenerate preliminary loadsheet</ModalHeader>
      <ModalBody className="flex flex-col gap-4 text-gray-900 dark:text-gray-100">
        <p>
          Revision <span className="font-mono font-bold">{preliminary.revision}</span> is issued again as revision{" "}
          <span className="font-mono font-bold">{preliminary.revision + 1}</span>.
        </p>
        {layout === null ? (
          <p>
            <span className="font-mono font-bold">{flight.aircraft.registration}</span> has no cabin layout, so nobody
            is seated and there is no passenger manifest. Assign a layout to the aircraft first. The cargo manifest and
            the NOTOC are drawn again.
          </p>
        ) : (
          <p>
            Passengers are seated in the <span className="font-mono font-bold">{layout}</span> cabin. Those it has no
            seats for are offloaded, and their mass comes off the payload and the zero fuel weight. The passenger and
            cargo manifests and the NOTOC are drawn again.
          </p>
        )}
        {pilotCheckedIn && (
          <p>
            The pilot has checked in. Their briefing will tell them a new version of the passenger manifest is
            available, as names, seats and special requests may change.
          </p>
        )}
      </ModalBody>
      <ModalActions
        cancel={{ onClick: cancel }}
        confirm={{
          label: "Regenerate loadsheet for flight",
          onClick: () => regenerate(flight.id),
          trailing: <span className="font-mono font-bold">{flight.flightNumberWithoutSpaces}</span>,
        }}
      />
    </Modal>
  );
}
