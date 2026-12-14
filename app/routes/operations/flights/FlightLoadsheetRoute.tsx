import type { Route } from ".react-router/types/app/routes/operations/flights/+types/FlightLoadsheetRoute";
import React, { useState } from "react";
import { useLoaderData, useRevalidator } from "react-router";
import { useToast } from "~/app-state/useToast";
import type { Loadsheet } from "~/features/flight";
import { FlightCrewCard } from "~/features/flight/components/Crew/CrewCard";
import { FlightFuelCard } from "~/features/flight/components/Fuel/FuelCard";
import { FuelAndLoadsheetPanel } from "~/features/flight/components/FuelAndLoadsheet/FuelAndLoadsheetPanel";
import { RegeneratePreliminaryLoadsheetModal } from "~/features/flight/components/Modal/RegeneratePreliminaryLoadsheetModal";
import { UpdatePreliminaryLoadsheetModal } from "~/features/flight/components/Modal/UpdatePreliminaryLoadsheetModal";
import { loadsheetPassengers } from "~/features/flight/model/calculation/loadsheets.calculation";
import { describeLoadsheetRefusal } from "~/features/flight/model/mapper/loadsheetRefusal.mapper";
import {
  canUpdatePreliminaryLoadsheet,
  isManifestRedrawnUnderCaptain,
} from "~/features/flight/model/policy/loadsheet.policy";
import { FlightService } from "~/features/flight/service";
import { RouteBriefingProvider } from "~/features/route/hooks/useRouteBriefing";
import { useApi } from "~/shared/api/useApi";

export async function clientLoader({ params }: Route.ClientLoaderArgs) {
  const service = new FlightService();
  const [flight, loadsheets] = await Promise.all([service.fetchById(params.id), service.fetchLoadsheets(params.id)]);
  return { flight, loadsheets };
}

export default function FlightLoadsheetRoute() {
  const { flight, loadsheets } = useLoaderData<typeof clientLoader>();
  const { flightService } = useApi();
  const { success, error } = useToast();
  const revalidator = useRevalidator();
  const [editing, setEditing] = useState(false);
  const [regenerating, setRegenerating] = useState(false);

  const canEditPreliminary = canUpdatePreliminaryLoadsheet(flight.status);

  const handleUpdate = async (flightId: string, loadsheet: Loadsheet) => {
    try {
      await flightService.updatePreliminaryLoadsheet(flightId, loadsheet);
      success("Preliminary loadsheet updated.");
      setEditing(false);
      revalidator.revalidate();
    } catch (reason: unknown) {
      error(
        describeLoadsheetRefusal(reason, flight.aircraft.cabinLayout?.id ?? null) ??
          "Failed to update preliminary loadsheet. Try again.",
      );
    }
  };

  const handleRegenerate = async (flightId: string) => {
    try {
      await flightService.regeneratePreliminaryLoadsheet(flightId);
      success("Preliminary loadsheet regenerated.");
      setRegenerating(false);
      revalidator.revalidate();
    } catch (reason: unknown) {
      error(
        describeLoadsheetRefusal(reason, flight.aircraft.cabinLayout?.id ?? null) ??
          "Failed to regenerate preliminary loadsheet. Try again.",
      );
    }
  };

  return (
    <div className="mt-3">
      <RouteBriefingProvider flight={flight} loadsheets={loadsheets}>
        <FuelAndLoadsheetPanel
          flightId={flight.id}
          serviceType={flight.serviceType}
          preliminary={loadsheets.preliminary}
          final={loadsheets.final}
          fuel={<FlightFuelCard flight={flight} loadsheets={loadsheets} className="lg:col-span-1" />}
          canEditPreliminary={canEditPreliminary}
          onEditPreliminary={() => setEditing(true)}
          onRegeneratePreliminary={() => setRegenerating(true)}
          crew={
            <FlightCrewCard flight={flight} passengers={loadsheetPassengers(loadsheets)} className="lg:col-span-1" />
          }
        />
      </RouteBriefingProvider>

      {editing && (
        <UpdatePreliminaryLoadsheetModal
          flight={flight}
          preliminary={loadsheets.preliminary}
          update={handleUpdate}
          cancel={() => setEditing(false)}
        />
      )}

      {regenerating && loadsheets.preliminary !== null && (
        <RegeneratePreliminaryLoadsheetModal
          flight={flight}
          preliminary={loadsheets.preliminary}
          pilotCheckedIn={isManifestRedrawnUnderCaptain(flight.status)}
          regenerate={handleRegenerate}
          cancel={() => setRegenerating(false)}
        />
      )}
    </div>
  );
}
