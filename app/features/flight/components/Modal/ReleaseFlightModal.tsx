import { Modal, ModalBody, ModalHeader } from "flowbite-react";
import { Form, Formik } from "formik";
import React from "react";
import { type CaptainFormData, initCaptainData } from "~/features/flight/form";
import type { Flight } from "~/features/flight/model/flight.model";
import { captainSchema } from "~/features/flight/schema";
import { PilotLookupInputBlock } from "~/features/user/components/PilotLookupInputBlock";
import { formatDate } from "~/shared/lib/time";
import { FocusFirstError } from "~/shared/ui/Form/FocusFirstError";
import { ModalActions } from "~/shared/ui/Modal/ModalActions";

type Props = {
  flight: Flight;
  defaultCaptainId: string | null;
  release: (flightId: string, captainId: string) => Promise<void> | void;
  cancel: () => void;
};

export function ReleaseFlightModal({ flight, defaultCaptainId, release, cancel }: Props) {
  return (
    <Modal show onClose={cancel}>
      <ModalHeader>Release flight</ModalHeader>
      <Formik<CaptainFormData>
        initialValues={initCaptainData(defaultCaptainId)}
        validationSchema={captainSchema}
        onSubmit={(values) => release(flight.id, values.captainId)}
      >
        {({ errors, touched, isSubmitting, setFieldValue }) => (
          <Form className="flex min-h-0 flex-1 flex-col">
            <FocusFirstError />
            <ModalBody className="flex flex-col gap-4 text-gray-900 dark:text-gray-100">
              <p>
                You are going to release flight <span className="font-bold">{flight.flightNumber} </span>
                from{" "}
                <span className="font-bold">
                  {flight.departureAirport.city.name} ({flight.departureAirport.iataCode}){" "}
                </span>
                to{" "}
                <span className="font-bold">
                  {flight.destinationAirport.city.name} ({flight.destinationAirport.iataCode})
                </span>
                , departing at <span className="font-bold">{formatDate(flight.timesheet.scheduled.takeoffTime)}</span>.
              </p>
              <PilotLookupInputBlock
                htmlName="captainId"
                label="Captain’s license ID or email"
                defaultValue={defaultCaptainId ?? undefined}
                setFieldValue={setFieldValue}
                errors={touched.captainId && errors.captainId ? [errors.captainId] : []}
              />
              <p>
                After you release the flight, only its captain will be able to start the flight plan.{" "}
                <span className="font-bold">Removing a flight </span>
                and
                <span className="font-bold"> changing the schedule </span>
                won’t be available anymore.
              </p>
            </ModalBody>
            <ModalActions
              cancel={{ onClick: cancel }}
              pending={isSubmitting}
              confirm={{
                label: "Release flight",
                type: "submit",
                trailing: <span className="font-mono font-bold">{flight.flightNumberWithoutSpaces}</span>,
              }}
            />
          </Form>
        )}
      </Formik>
    </Modal>
  );
}
