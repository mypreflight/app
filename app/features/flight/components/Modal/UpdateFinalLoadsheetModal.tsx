import React, { useEffect, useState } from "react";
import { LoadsheetFormModal } from "~/features/flight/components/Modal/LoadsheetFormModal";
import type { FlatLoadsheetFormData } from "~/features/flight/form";
import { useCabinCapacity } from "~/features/flight/hooks/useCabinCapacity";
import { type Flight, FlightServiceType, type Loadsheet } from "~/features/flight/model/flight.model";
import { EMPTY_LOADSHEET } from "~/features/flight/model/loadsheets.model";
import { loadsheetToFlatLoadsheet } from "~/features/flight/model/mapper/flatForm.mapper";
import { NotocConfirmationStep } from "~/features/notoc/components/NotocConfirmationStep";
import { useApi } from "~/shared/api/useApi";

type Props = {
  flight: Flight;
  preliminary: Loadsheet | null;
  update: (loadsheet: Loadsheet) => void;
  cancel: () => void;
};

export function UpdateFinalLoadsheetModal({ flight, preliminary, update, cancel }: Props) {
  const base = preliminary ?? EMPTY_LOADSHEET;
  const { flightService } = useApi();
  const capacity = useCabinCapacity(flight);
  const [initialValues, setInitialValues] = useState<FlatLoadsheetFormData | null>(null);

  const isCargo = flight.serviceType === FlightServiceType.Cargo;
  const carriesPassengers = !isCargo && flight.aircraft.cabinLayout !== null;

  useEffect(() => {
    if (!carriesPassengers) {
      setInitialValues(loadsheetToFlatLoadsheet(base));
      return;
    }

    let cancelled = false;

    flightService
      .fetchManifestByFlightId(flight.id)
      .then((manifest) => {
        if (!cancelled) {
          setInitialValues({
            ...loadsheetToFlatLoadsheet(base),
            passengers: manifest.passengerCount,
            passengersByCabin: manifest.passengersByCabin,
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setInitialValues(loadsheetToFlatLoadsheet(base));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [flightService, flight.id, base, carriesPassengers]);

  if (initialValues === null) {
    return null;
  }

  return (
    <LoadsheetFormModal
      action={{ load: "Confirm payload", fuel: "Confirm final fuel", notoc: "Confirm notification to captain" }}
      formId="updateFinalLoadsheetForm"
      loadsheet={base}
      reference={preliminary}
      initialValues={initialValues}
      timesheet={flight.timesheet}
      capacity={capacity}
      serviceType={flight.serviceType}
      requiresConfirmation
      notoc={<NotocConfirmationStep flight={flight} />}
      confirmLabel={isCargo ? "Finish loading" : "Finish boarding"}
      confirmTrailing={<span className="font-mono font-bold">{flight.flightNumberWithoutSpaces}</span>}
      submit={update}
      cancel={cancel}
    />
  );
}
