import { Modal, ModalBody, ModalHeader } from "flowbite-react";
import React from "react";
import { useCabinCapacity } from "~/features/flight/hooks/useCabinCapacity";
import type { Flight, FlightLoadsheet } from "~/features/flight/model/flight.model";
import { ModalActions } from "~/shared/ui/Modal/ModalActions";

type Props = {
  flight: Flight;
  preliminary: FlightLoadsheet;
  pilotCheckedIn: boolean;
  regenerate: (flightId: string) => void;
  cancel: () => void;
};

export function RegeneratePassengerManifestModal({ flight, preliminary, pilotCheckedIn, regenerate, cancel }: Props) {
  const layout = flight.aircraft.cabinLayout?.id ?? null;
  const capacity = useCabinCapacity(flight);
  const seats = capacity?.totalSeats ?? null;
  const beyondSeats = seats !== null && preliminary.passengers > seats;

  return (
    <Modal show onClose={cancel}>
      <ModalHeader>Regenerate passenger manifest</ModalHeader>
      <ModalBody className="flex flex-col gap-4 text-gray-900 dark:text-gray-100">
        {layout === null ? (
          <p>
            <span className="font-mono font-bold">{flight.aircraft.registration}</span> has no cabin layout, so nobody
            is seated and there is no passenger manifest. Assign a layout to the aircraft first.
          </p>
        ) : (
          <p>
            The passenger manifest and the seat map are drawn again in the{" "}
            <span className="font-mono font-bold">{layout}</span> cabin, from revision{" "}
            <span className="font-mono font-bold">{preliminary.revision}</span> of the preliminary loadsheet. The
            loadsheet keeps its figures and its revision, and the cargo manifest stays as it is.
          </p>
        )}
        {beyondSeats && (
          <p>
            The loadsheet plans <span className="font-mono font-bold">{preliminary.passengers}</span> passengers and the
            cabin has <span className="font-mono font-bold">{seats}</span> seats. The loadsheet keeps all of them and
            their weights, and the manifest names <span className="font-mono font-bold">{seats}</span>.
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
          label: "Regenerate manifest for flight",
          onClick: () => regenerate(flight.id),
          trailing: <span className="font-mono font-bold">{flight.flightNumberWithoutSpaces}</span>,
        }}
      />
    </Modal>
  );
}
