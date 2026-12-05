import type { FormikHelpers } from "formik";
import React from "react";
import { useRevalidator } from "react-router";
import { useToast } from "~/app-state/useToast";
import type { Airport } from "~/features/airport";
import { RunwayFormFields } from "~/features/runway/components/RunwayFormFields";
import type { CreateRunwayFormData } from "~/features/runway/form";
import { runwayFormDataToRequest, runwayToFormData } from "~/features/runway/model/mapper/runwayForm.mapper";
import type { Runway } from "~/features/runway/model/runway.model";
import { createRunwaySchema } from "~/features/runway/schema";
import { useApi } from "~/shared/api/useApi";
import { handleFormikApiError } from "~/shared/lib/handleFormikApiError";
import { FormModal } from "~/shared/ui/Form/FormModal";

type Props = {
  airport: Airport;
  runway: Runway;
  close: () => void;
};

export function EditRunwayModal({ airport, runway, close }: Props) {
  const { runwayService } = useApi();
  const { error, success } = useToast();
  const revalidator = useRevalidator();

  const handleSubmit = async (
    values: CreateRunwayFormData,
    { setErrors, setSubmitting }: FormikHelpers<CreateRunwayFormData>,
  ) => {
    try {
      await runwayService.update(airport.id, runway.id, runwayFormDataToRequest(values));
      success(`Runway ${runway.designator} updated.`);
      close();
      revalidator.revalidate();
    } catch (err) {
      handleFormikApiError<CreateRunwayFormData>(err, setErrors, error, "Failed to update runway. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <FormModal<CreateRunwayFormData>
      context="Runway"
      title={`Edit ${runway.designator}`}
      submitLabel="Save changes"
      initialValues={runwayToFormData(runway)}
      validationSchema={createRunwaySchema}
      onSubmit={handleSubmit}
      close={close}
      size="4xl"
    >
      <RunwayFormFields airportLocation={airport.location} />
    </FormModal>
  );
}
