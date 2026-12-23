import { Modal, ModalBody, ModalHeader } from "flowbite-react";
import React from "react";
import { HiPencil } from "react-icons/hi";
import { LoadsheetFigureList } from "~/features/flight/components/FuelAndLoadsheet/LoadsheetFigureList";
import { loadsheetIssuer, type SeatOverflow } from "~/features/flight/model/calculation/loadsheets.calculation";
import type { Flight, FlightLoadsheet } from "~/features/flight/model/flight.model";
import { LoadsheetIssuer } from "~/features/flight/model/loadsheets.model";
import { toHuman } from "~/i18n/translate";
import { isSameUtcDay } from "~/shared/lib/date";
import { FormattedIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";
import { FormattedIcaoTime } from "~/shared/ui/Date/FormattedIcaoTime";
import { ModalActions } from "~/shared/ui/Modal/ModalActions";

type Props = {
  flight: Flight;
  loadsheet: FlightLoadsheet;
  overflow: SeatOverflow | null;
  accept: () => void;
  edit: () => void;
  cancel: () => void;
};

type IssuedAtProps = {
  at: Date;
};

function IssuedAt({ at }: IssuedAtProps) {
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

type OverflowNoteProps = {
  overflow: SeatOverflow;
};

function OverflowNote({ overflow }: OverflowNoteProps) {
  const count = (value: number) => <span className="font-mono font-bold">{value}</span>;

  return (
    <p>
      {overflow.cabin === null ? (
        <>
          The loadsheet plans {count(overflow.passengers)} passengers and the cabin has {count(overflow.seats)} seats.
        </>
      ) : (
        <>
          The loadsheet plans {count(overflow.passengers)} passengers in{" "}
          {toHuman.cabinLayout.cabinClass(overflow.cabin).toLowerCase()}, which has {count(overflow.seats)} seats.
        </>
      )}{" "}
      Edit it to finish boarding.
    </p>
  );
}

export function FinalLoadsheetReviewModal({ flight, loadsheet, overflow, accept, edit, cancel }: Props) {
  const ownPlan = loadsheetIssuer(loadsheet, flight.pilot?.id ?? null) === LoadsheetIssuer.Pilot;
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
            <LoadsheetFigureList loadsheet={loadsheet} serviceType={flight.serviceType} />
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Revision <span className="font-mono font-bold">{loadsheet.revision}</span>, issued{" "}
              <IssuedAt at={loadsheet.issuedAt} />
            </p>
          </div>

          {overflow !== null && <OverflowNote overflow={overflow} />}
        </div>
      </ModalBody>
      <ModalActions
        cancel={{ onClick: cancel }}
        secondary={{ label: "Edit", icon: HiPencil, onClick: edit }}
        confirm={{ label: "Accept", onClick: accept, disabled: overflow !== null }}
      />
    </Modal>
  );
}
