import { Modal, ModalBody, ModalHeader } from "flowbite-react";
import { Form, Formik } from "formik";
import React from "react";
import { useNavigate } from "react-router";
import { useToast } from "~/app-state/useToast";
import { RotationTmi } from "~/features/rotation/components/RotationTmi";
import type { CreateRotationRequest } from "~/features/rotation/request";
import { createRotationSchema } from "~/features/rotation/schema";
import { PilotLookupInputBlock } from "~/features/user/components/PilotLookupInputBlock";
import { useApi } from "~/shared/api/useApi";
import { FocusFirstError } from "~/shared/ui/Form/FocusFirstError";
import { ManagedFloatingInputBlock } from "~/shared/ui/Form/Managed/ManagedFloatingInputBlock";
import { ModalActions } from "~/shared/ui/Modal/ModalActions";

type Props = {
  operatorId: string;
  onClose: () => void;
};

export function RotationModal({ operatorId, onClose }: Props) {
  const { rotationService } = useApi();
  const { error } = useToast();
  const navigate = useNavigate();

  const submit = async (values: CreateRotationRequest) => {
    try {
      const rotation = await rotationService.create(operatorId, values);
      navigate(`/operators/${operatorId}/rotations/${rotation.id}`, { viewTransition: true });
    } catch (creationError) {
      error((creationError as { message?: string })?.message ?? "Could not create the rotation. Try again.");
    }
  };

  return (
    <Modal show size="lg" onClose={onClose}>
      <ModalHeader>Create rotation</ModalHeader>
      <Formik<CreateRotationRequest>
        initialValues={{ name: "", pilotId: "" }}
        validationSchema={createRotationSchema}
        onSubmit={submit}
      >
        {({ errors, touched, setFieldValue }) => (
          <Form className="flex min-h-0 flex-1 flex-col">
            <FocusFirstError />
            <ModalBody className="flex flex-col gap-4">
              <RotationTmi />
              <ManagedFloatingInputBlock field="name" label="Rotation name" />
              <PilotLookupInputBlock
                htmlName="pilotId"
                label="Pilot license ID or email"
                setFieldValue={setFieldValue}
                errors={touched.pilotId && errors.pilotId ? [errors.pilotId] : []}
              />
            </ModalBody>
            <ModalActions cancel={{ onClick: onClose }} confirm={{ label: "Create rotation", type: "submit" }} />
          </Form>
        )}
      </Formik>
    </Modal>
  );
}
