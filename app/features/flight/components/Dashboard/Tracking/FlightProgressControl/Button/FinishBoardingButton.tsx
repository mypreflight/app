import { Button } from "flowbite-react";
import React, { useState } from "react";
import { useToast } from "~/app-state/useToast";
import type { FlightProgressButtonProps } from "~/features/flight/components/Dashboard/Tracking/FlightProgressControl/progressButton";
import { UpdateFinalLoadsheetModal } from "~/features/flight/components/Modal/UpdateFinalLoadsheetModal";
import { useTrackedFlight } from "~/features/flight/hooks/useTrackedFlight";
import { reconcileManifest } from "~/features/flight/model/calculation/reconciliation.calculation";
import type { FlightManifest } from "~/features/flight/model/flight.model";
import { FlightServiceType, type Loadsheet } from "~/features/flight/model/flight.model";
import { describeLoadsheetRefusal } from "~/features/flight/model/mapper/loadsheetRefusal.mapper";
import { describeReconciliation } from "~/features/flight/model/mapper/reconciliation.mapper";
import { useApi } from "~/shared/api/useApi";

export function FinishBoardingButton({ tone }: FlightProgressButtonProps) {
  const { flight, loadsheets, finishBoarding } = useTrackedFlight();
  const { flightService } = useApi();
  const { success, error } = useToast();
  const [showModal, setShowModal] = useState(false);
  const handlingNoun = flight?.serviceType === FlightServiceType.Cargo ? "loading" : "boarding";

  const readManifest = async (): Promise<FlightManifest | null> => {
    if (!flight || flight.aircraft.cabinLayout === null) {
      return null;
    }

    return flightService.fetchManifestByFlightId(flight.id).catch(() => null);
  };

  const reportReconciliation = async (released: FlightManifest | null): Promise<void> => {
    if (released === null) {
      return;
    }

    try {
      const boarded = await readManifest();

      if (boarded === null) {
        return;
      }

      const reconciliation = reconcileManifest(released, boarded);

      if (reconciliation !== null) {
        success(describeReconciliation(reconciliation));
      }
    } catch {
      return;
    }
  };

  const handleFinishBoarding = async (loadsheet: Loadsheet | null): Promise<void> => {
    const released = await readManifest();

    await finishBoarding(loadsheet)
      .then(async () => {
        setShowModal(false);
        await reportReconciliation(released);
      })
      .catch((err: unknown) => {
        const refusal = describeLoadsheetRefusal(err, flight?.aircraft.cabinLayout?.id ?? null);

        if (refusal === null) {
          console.error("Failed to finish boarding", err);
          error(`Could not finish ${handlingNoun}. Try again.`);
          return;
        }

        error(refusal);
      });
  };

  if (!flight) {
    return null;
  }

  return (
    <>
      <Button color={tone} onClick={() => setShowModal(true)}>
        Finish {handlingNoun}
      </Button>
      {showModal && (
        <UpdateFinalLoadsheetModal
          flight={flight}
          preliminary={loadsheets.preliminary}
          update={handleFinishBoarding}
          cancel={() => setShowModal(false)}
        />
      )}
    </>
  );
}
