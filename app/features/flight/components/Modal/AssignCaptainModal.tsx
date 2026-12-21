import { Modal, ModalBody, ModalHeader } from "flowbite-react";
import { Form, Formik } from "formik";
import React from "react";
import { type CaptainFormData, initCaptainData } from "~/features/flight/form";
import type { Flight } from "~/features/flight/model/flight.model";
import { captainSchema } from "~/features/flight/schema";
import { PilotLookupInputBlock } from "~/features/user/components/PilotLookupInputBlock";
import { ModalActions } from "~/shared/ui/Modal/ModalActions";

type Props = {
  flight: Flight;
  defaultCaptainId: string | null;
  assign: (flightId: string, captainId: string) => Promise<void> | void;
  cancel: () => void;
};

export function AssignCaptainModal({ flight, defaultCaptainId, assign, cancel }: Props) {
  return (
    <Modal show onClose={cancel}>
      <ModalHeader>Change captain</ModalHeader>
      <Formik<CaptainFormData>
        initialValues={initCaptainData(defaultCaptainId)}
        validationSchema={captainSchema}
        onSubmit={(values) => assign(flight.id, values.captainId)}
      >
        {({ errors, touched, isSubmitting, setFieldValue }) => (
          <Form className="flex min-h-0 flex-1 flex-col">
            <ModalBody className="flex flex-col gap-4 text-gray-900 dark:text-gray-100">
              <p>
                {flight.pilot === null ? (
                  <>
                    Flight <span className="font-bold">{flight.flightNumber}</span> was released before captains were
                    assigned, so no pilot can check in to it until you give it one.
                  </>
                ) : (
                  <>
                    Flight <span className="font-bold">{flight.flightNumber}</span> is released to{" "}
                    <span className="font-bold">{flight.pilot.name}</span>. Only the captain can check in to it.
                  </>
                )}
              </p>
              <PilotLookupInputBlock
                htmlName="captainId"
                label="Captain’s license ID or email"
                defaultValue={defaultCaptainId ?? undefined}
                setFieldValue={setFieldValue}
                errors={touched.captainId && errors.captainId ? [errors.captainId] : []}
              />
            </ModalBody>
            <ModalActions
              cancel={{ onClick: cancel }}
              pending={isSubmitting}
              confirm={{
                label: "Assign captain",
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
