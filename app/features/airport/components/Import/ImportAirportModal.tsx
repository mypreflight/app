import type { FormikHelpers } from "formik";
import React from "react";
import { useToast } from "~/app-state/useToast";
import { type ImportAirportFormData, initImportAirportData } from "~/features/airport/form";
import type { ManagedAirport } from "~/features/airport/model/airport.model";
import { importAirportSchema } from "~/features/airport/schema";
import { useApi } from "~/shared/api/useApi";
import { handleFormikApiError } from "~/shared/lib/handleFormikApiError";
import { FormModal } from "~/shared/ui/Form/FormModal";
import { ManagedFloatingInputBlock } from "~/shared/ui/Form/Managed/ManagedFloatingInputBlock";

type Props = {
  close: () => void;
  onImported: (airport: ManagedAirport) => void;
  onEnterByHand: () => void;
};

export function ImportAirportModal({ close, onImported, onEnterByHand }: Props) {
  const { airportService } = useApi();
  const { success } = useToast();

  const handleSubmit = async (
    values: ImportAirportFormData,
    { setErrors, setSubmitting }: FormikHelpers<ImportAirportFormData>,
  ) => {
    try {
      const imported = await airportService.importByIataCode({ iataCode: values.iataCode.trim().toUpperCase() });
      success(`Airport ${imported.iataCode} created. OpenStreetMap is read in the background.`);
      onImported(imported);
    } catch (err) {
      handleFormikApiError<ImportAirportFormData>(
        err,
        setErrors,
        (message) => setErrors({ iataCode: message }),
        "The airport could not be imported. Try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <FormModal<ImportAirportFormData>
      title="Create airport"
      submitLabel="Import airport"
      initialValues={initImportAirportData()}
      validationSchema={importAirportSchema}
      onSubmit={handleSubmit}
      close={close}
      size="lg"
    >
      <div className="flex flex-col gap-4">
        <p className="text-sm text-gray-600 dark:text-gray-300">
          Type the airport's IATA code. Its codes, name, city, country, time zone and position come from SkyLink, and
          its boundary, runways, terminals, stands and gates from OpenStreetMap, read in the background and taken as
          they come.
        </p>
        <ManagedFloatingInputBlock field="iataCode" label="IATA code" autoComplete="off" />
        <p className="text-sm text-gray-600 dark:text-gray-300">
          Not in SkyLink?{" "}
          <button
            type="button"
            onClick={onEnterByHand}
            className="cursor-pointer font-medium text-indigo-700 underline-offset-2 hover:underline focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-indigo-300"
          >
            Enter the details by hand
          </button>
        </p>
      </div>
    </FormModal>
  );
}
