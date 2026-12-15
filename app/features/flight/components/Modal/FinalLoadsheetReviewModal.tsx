import { Modal, ModalBody, ModalHeader } from "flowbite-react";
import React from "react";
import { HiPencil } from "react-icons/hi";
import { LoadsheetFigureList } from "~/features/flight/components/FuelAndLoadsheet/LoadsheetFigures";
import { loadsheetIssuer } from "~/features/flight/model/calculation/loadsheets.calculation";
import type { Flight, FlightLoadsheet, Loadsheet } from "~/features/flight/model/flight.model";
import { LoadsheetIssuer } from "~/features/flight/model/loadsheets.model";
import { isSameUtcDay } from "~/shared/lib/date";
import { FormattedIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";
import { FormattedIcaoTime } from "~/shared/ui/Date/FormattedIcaoTime";
import { ModalActions } from "~/shared/ui/Modal/ModalActions";

type Props = {
  flight: Flight;
  loadsheet: FlightLoadsheet;
  seated: Loadsheet;
  accept: () => void;
  edit: () => void;
  cancel: () => void;
};

function IssuedAt({ at }: { at: Date }) {
  return (
    <span className="font-mono font-bold">
      {!isSameUtcDay(at, new Date()) && (
        <>
          <FormattedIcaoDate date={at} />{" "}
        </>
      )}
      <FormattedIcaoTime date={at} />
    </span>
  );
}

export function FinalLoadsheetReviewModal({ flight, loadsheet, seated, accept, edit, cancel }: Props) {
  const ownPlan = loadsheetIssuer(loadsheet, flight.pilot?.id ?? null) === LoadsheetIssuer.Pilot;
  const offSeats = loadsheet.passengers - seated.passengers;
  const flightNumber = <span className="font-mono font-bold">{flight.flightNumberWithoutSpaces}</span>;

  return (
    <Modal size="xl" className="text-gray-800 dark:text-white" show onClose={cancel}>
      <ModalHeader>Final loadsheet</ModalHeader>
      <ModalBody>
        <div className="flex flex-col gap-5 text-sm text-gray-900 dark:text-gray-100">
          <p>
            {ownPlan ? (
              <>This is the loadsheet from your flight plan for {flightNumber}.</>
            ) : (
              <>Operations issued this loadsheet as the final one for {flightNumber}.</>
            )}{" "}
            Accept it if it matches what you loaded, or edit it.
          </p>

          <div className="flex flex-col gap-3 rounded-xl border border-gray-200 px-4 py-3 dark:border-gray-700">
            <LoadsheetFigureList loadsheet={seated} serviceType={flight.serviceType} />
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Revision <span className="font-mono font-bold">{loadsheet.revision}</span>, issued{" "}
              <IssuedAt at={loadsheet.issuedAt} />
            </p>
          </div>

          {offSeats > 0 && (
            <p>
              The loadsheet plans <span className="font-mono font-bold">{loadsheet.passengers}</span> passengers and the
              cabin has <span className="font-mono font-bold">{seated.passengers}</span> seats. The final names{" "}
              <span className="font-mono font-bold">{seated.passengers}</span> and keeps the weights as issued.
            </p>
          )}
        </div>
      </ModalBody>
      <ModalActions
        cancel={{ onClick: cancel }}
        secondary={{ label: "Edit", icon: HiPencil, onClick: edit }}
        confirm={{ label: "Accept", onClick: accept }}
      />
    </Modal>
  );
}
