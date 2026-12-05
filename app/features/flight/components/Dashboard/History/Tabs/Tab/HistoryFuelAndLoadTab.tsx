import React from "react";
import { FlightCrewCard } from "~/features/flight/components/Crew/CrewCard";
import { FuelAndLoadsheetPanel } from "~/features/flight/components/FuelAndLoadsheet/FuelAndLoadsheetPanel";
import { useHistoryFlight } from "~/features/flight/hooks/useHistoryFlight";
import { loadsheetPassengers } from "~/features/flight/model/calculation/loadsheets.calculation";

export function HistoryFuelAndLoadTab() {
  const { flight, loadsheets } = useHistoryFlight();

  if (!flight) return null;

  return (
    <FuelAndLoadsheetPanel
      flightId={flight.id}
      serviceType={flight.serviceType}
      preliminary={loadsheets.preliminary}
      final={loadsheets.final}
      timesheet={flight.timesheet}
      crew={<FlightCrewCard flight={flight} passengers={loadsheetPassengers(loadsheets)} className="lg:col-span-1" />}
    />
  );
}
