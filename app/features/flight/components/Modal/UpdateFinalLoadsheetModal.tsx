import React, { useMemo, useState } from "react";
import { FinalLoadsheetReviewModal } from "~/features/flight/components/Modal/FinalLoadsheetReviewModal";
import { LoadsheetFormModal } from "~/features/flight/components/Modal/LoadsheetFormModal";
import { capacityOf } from "~/features/flight/hooks/useCabinCapacity";
import { useFlightCabin } from "~/features/flight/hooks/useFlightCabin";
import { seatedLoadsheet, seatOverflow } from "~/features/flight/model/calculation/loadsheets.calculation";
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

type Mode = "review" | "accept" | "edit";

export function UpdateFinalLoadsheetModal({ flight, preliminary, update, cancel }: Props) {
  const cabin = useFlightCabin(flight);
  const [mode, setMode] = useState<Mode>(preliminary === null ? "edit" : "review");

  const isCargo = flight.serviceType === FlightServiceType.Cargo;
  const capacity = useMemo(
    () =>
      cabin.status === "ready" && cabin.seatMap !== null ? capacityOf(cabin.manifest.cabinLayout, cabin.seatMap) : null,
    [cabin],
  );
  const seated = preliminary === null ? EMPTY_LOADSHEET : seatedLoadsheet(preliminary, capacity);

  if (preliminary !== null && mode === "review") {
    return (
      <FinalLoadsheetReviewModal
        flight={flight}
        loadsheet={preliminary}
        overflow={seatOverflow(preliminary, capacity)}
        accept={() => setMode("accept")}
        edit={() => setMode("edit")}
        cancel={cancel}
      />
    );
  }

  const accepting = mode === "accept";

  return (
    <LoadsheetFormModal
      key={mode}
      action={{ load: "Confirm payload", fuel: "Confirm final fuel", notoc: "Confirm notification to captain" }}
      formId="updateFinalLoadsheetForm"
      loadsheet={seated}
      reference={preliminary}
      timesheet={flight.timesheet}
      capacity={capacity}
      serviceType={flight.serviceType}
      size="xl"
      readOnly={accepting}
      requiresConfirmation
      notoc={<NotocConfirmationStep flight={flight} />}
      confirmLabel={isCargo ? "Finish loading" : "Finish boarding"}
      confirmTrailing={<span className="font-mono font-bold">{flight.flightNumberWithoutSpaces}</span>}
      cancelLabel={preliminary === null ? undefined : "Back"}
      submit={(loadsheet) => update(accepting ? null : loadsheet)}
      cancel={preliminary === null ? cancel : () => setMode("review")}
    />
  );
}
