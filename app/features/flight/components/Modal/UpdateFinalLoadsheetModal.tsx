import React, { useMemo, useState } from "react";
import { FinalLoadsheetReviewModal } from "~/features/flight/components/Modal/FinalLoadsheetReviewModal";
import { LoadsheetFormModal } from "~/features/flight/components/Modal/LoadsheetFormModal";
import { capacityOf } from "~/features/flight/hooks/useCabinCapacity";
import { useFlightCabin } from "~/features/flight/hooks/useFlightCabin";
import { seatedLoadsheet } from "~/features/flight/model/calculation/loadsheets.calculation";
import {
  type Flight,
  type FlightLoadsheet,
  FlightServiceType,
  type Loadsheet,
} from "~/features/flight/model/flight.model";
import { EMPTY_LOADSHEET } from "~/features/flight/model/loadsheets.model";
import { NotocConfirmationStep } from "~/features/notoc/components/NotocConfirmationStep";

type Props = {
  flight: Flight;
  preliminary: FlightLoadsheet | null;
  update: (loadsheet: Loadsheet | null) => void;
  cancel: () => void;
};

export function UpdateFinalLoadsheetModal({ flight, preliminary, update, cancel }: Props) {
  const cabin = useFlightCabin(flight);
  const [editing, setEditing] = useState(preliminary === null);

  const isCargo = flight.serviceType === FlightServiceType.Cargo;
  const capacity = useMemo(
    () =>
      cabin.status === "ready" && cabin.seatMap !== null ? capacityOf(cabin.manifest.cabinLayout, cabin.seatMap) : null,
    [cabin],
  );
  const seated = preliminary === null ? EMPTY_LOADSHEET : seatedLoadsheet(preliminary, capacity);

  if (preliminary !== null && !editing) {
    return (
      <FinalLoadsheetReviewModal
        flight={flight}
        loadsheet={preliminary}
        seated={seated}
        accept={() => update(null)}
        edit={() => setEditing(true)}
        cancel={cancel}
      />
    );
  }

  return (
    <LoadsheetFormModal
      action={{ load: "Confirm payload", fuel: "Confirm final fuel", notoc: "Confirm notification to captain" }}
      formId="updateFinalLoadsheetForm"
      loadsheet={seated}
      reference={preliminary}
      timesheet={flight.timesheet}
      capacity={capacity}
      serviceType={flight.serviceType}
      requiresConfirmation
      notoc={<NotocConfirmationStep flight={flight} />}
      confirmLabel={isCargo ? "Finish loading" : "Finish boarding"}
      confirmTrailing={<span className="font-mono font-bold">{flight.flightNumberWithoutSpaces}</span>}
      cancelLabel={preliminary === null ? undefined : "Back"}
      submit={update}
      cancel={preliminary === null ? cancel : () => setEditing(false)}
    />
  );
}
