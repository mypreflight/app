import { Button, Modal, ModalBody, ModalHeader, Radio } from "flowbite-react";
import { Formik, Form as FormikForm, type FormikHelpers, useField } from "formik";
import React from "react";
import { FaPlaneCircleExclamation } from "react-icons/fa6";
import { useToast } from "~/app-state/useToast";
import { type CancelFlightFormData, initCancelFlightData } from "~/features/flight/form";
import { useTrackedFlight } from "~/features/flight/hooks/useTrackedFlight";
import {
  CANCELLATION_NOTE_MAX_LENGTH,
  CancelledLegChoice,
  FlightCancellationReason,
  STATED_CANCELLATION_REASONS,
} from "~/features/flight/model/cancellation.model";
import { cancelFlightFormDataToRequest } from "~/features/flight/model/mapper/cancellation.mapper";
import { cancelFlightSchema } from "~/features/flight/schema";
import { toHuman } from "~/i18n/translate";
import { handleFormikApiError } from "~/shared/lib/handleFormikApiError";
import { FocusFirstError } from "~/shared/ui/Form/FocusFirstError";
import { InputErrorList } from "~/shared/ui/Form/InputErrorList";
import { ManagedSelectBlock } from "~/shared/ui/Form/Managed/ManagedSelectBlock";
import { ManagedTextareaBlock } from "~/shared/ui/Form/Managed/ManagedTextareaBlock";
import { RequiredMark } from "~/shared/ui/Form/RequiredMark";
import { ModalActions } from "~/shared/ui/Modal/ModalActions";
import { ModalTitle } from "~/shared/ui/Modal/ModalTitle";

type Props = {
  close: () => void;
  onCancelled?: () => void;
  onReportDiversion?: () => void;
};

const FORM_ID = "cancelFlightForm";

const REASON_OPTIONS = [
  { value: "", label: "Choose a reason" },
  ...STATED_CANCELLATION_REASONS.map((reason) => ({ value: reason, label: toHuman.flight.cancellationReason(reason) })),
];

const LEG_CHOICES = [
  {
    value: CancelledLegChoice.FlyAgain,
    label: "Fly it again",
    description:
      "It goes back to Ready, so the same pilot or another can check in to it. This attempt stays in the history.",
  },
  {
    value: CancelledLegChoice.Drop,
    label: "Drop it",
    description: "It ends as Cancelled. On a rotation, the rotation moves on to its next leg.",
  },
];

function LegChoice() {
  const [field, meta, helpers] = useField<CancelFlightFormData["choice"]>("choice");
  const isError = Boolean(meta.touched && meta.error);

  return (
    <fieldset className="mb-4" aria-describedby={isError ? "choice-error" : undefined}>
      <legend className="mb-2 text-sm font-medium text-gray-900 dark:text-white">
        Operations planned this flight. What happens to it?
        <RequiredMark />
      </legend>
      <div className="flex flex-col gap-2">
        {LEG_CHOICES.map((choice) => (
          <label
            key={choice.value}
            htmlFor={`choice-${choice.value}`}
            className="flex cursor-pointer gap-3 rounded-xl border border-gray-200 p-3 has-checked:border-indigo-500 has-checked:bg-indigo-50 dark:border-gray-800 dark:has-checked:border-indigo-400 dark:has-checked:bg-indigo-500/10"
          >
            <Radio
              id={`choice-${choice.value}`}
              name="choice"
              value={choice.value}
              checked={field.value === choice.value}
              onChange={() => helpers.setValue(choice.value)}
              onBlur={() => helpers.setTouched(true)}
              className="mt-0.5 shrink-0"
            />
            <span className="min-w-0">
              <span className="block text-sm font-medium text-gray-900 dark:text-white">{choice.label}</span>
              <span className="block text-sm text-gray-600 dark:text-gray-400">{choice.description}</span>
            </span>
          </label>
        ))}
      </div>
      <InputErrorList id="choice-error" errorFocus={isError} errors={isError ? [meta.error as string] : []} />
    </fieldset>
  );
}

export function CancelFlightModal({ close, onCancelled, onReportDiversion }: Props) {
  const { flight, cancel } = useTrackedFlight();
  const { error, success } = useToast();

  if (flight === null) {
    return null;
  }

  const asksToFlyAgain = flight.isPlannedByOperations;

  const handleSubmit = async (
    values: CancelFlightFormData,
    { setErrors, setSubmitting }: FormikHelpers<CancelFlightFormData>,
  ) => {
    const request = cancelFlightFormDataToRequest(values);

    if (request === null) {
      setSubmitting(false);
      return;
    }

    try {
      await cancel(request);
      success(request.flyAgain ? "Flight cancelled and put back on the schedule." : "Flight cancelled.");
      close();
      onCancelled?.();
    } catch (err) {
      handleFormikApiError<CancelFlightFormData>(err, setErrors, error, "Failed to cancel the flight. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal size="lg" className="text-gray-800 dark:text-white" show onClose={close}>
      <ModalHeader>
        <ModalTitle context="Flight" action="Cancel" />
      </ModalHeader>
      <ModalBody>
        <p className="mb-4 text-sm text-gray-600 dark:text-gray-400">
          The flight ends here, and the aircraft and the pilot are back at {flight.departureAirport.iataCode}. It stays
          in the history with its reason. Only the captain and Operations see the reason and the note.
        </p>
        {onReportDiversion && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-200 p-3 dark:border-gray-800">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Landing somewhere else? Report a diversion instead.
            </p>
            <Button color="alternative" size="xs" onClick={onReportDiversion}>
              <FaPlaneCircleExclamation className="me-1.5" aria-hidden={true} />
              Report diversion
            </Button>
          </div>
        )}
        <Formik<CancelFlightFormData>
          initialValues={initCancelFlightData()}
          validationSchema={cancelFlightSchema(asksToFlyAgain)}
          onSubmit={handleSubmit}
        >
          {({ isSubmitting, values }) => (
            <FormikForm id={FORM_ID} noValidate>
              <FocusFirstError />
              <ManagedSelectBlock field="reason" label="Reason" options={REASON_OPTIONS} />
              <ManagedTextareaBlock
                field="note"
                label="Note"
                required={values.reason === FlightCancellationReason.Other}
                placeholder={`What happened? Up to ${CANCELLATION_NOTE_MAX_LENGTH} characters.`}
              />
              {asksToFlyAgain && <LegChoice />}
              <div className="hidden">
                <button type="submit" disabled={isSubmitting}>
                  submit
                </button>
              </div>
            </FormikForm>
          )}
        </Formik>
      </ModalBody>
      <ModalActions
        cancel={{ label: "Keep flight", onClick: close }}
        confirm={{ label: "Cancel flight", type: "submit", form: FORM_ID, tone: "danger" }}
      />
    </Modal>
  );
}
