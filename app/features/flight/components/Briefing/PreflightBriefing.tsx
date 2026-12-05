import React from "react";
import { AirportWeatherCard } from "~/features/airport/components/AirportWeatherCard";
import { useAirportWeather } from "~/features/airport/hooks/useAirportWeather";
import { BriefingAirportCard } from "~/features/flight/components/Briefing/Airport/BriefingAirportCard";
import { BriefingColumn, BriefingColumns } from "~/features/flight/components/Briefing/BriefingColumns";
import { GroundHandlingCard } from "~/features/flight/components/Briefing/GroundHandlingCard";
import { PassengersSummaryCard } from "~/features/flight/components/Briefing/PassengersSummaryCard";
import { BriefingCrewCard } from "~/features/flight/components/Crew/CrewCard";
import { BriefingFuelCard } from "~/features/flight/components/Fuel/FuelCard";
import { FuelAndLoadsheetPanel } from "~/features/flight/components/FuelAndLoadsheet/FuelAndLoadsheetPanel";
import { type FlightCabin, useFlightCabin } from "~/features/flight/hooks/useFlightCabin";
import { useTrackedFlight } from "~/features/flight/hooks/useTrackedFlight";
import { BriefingDocument } from "~/features/flight/model/briefingPhase.model";
import {
  type Flight,
  FlightServiceType,
  GroundHandlingService,
  type Loadsheets,
  type ManifestPassenger,
  type SpecialServiceRequest,
} from "~/features/flight/model/flight.model";

type Props = {
  documentHref: (document: BriefingDocument, request?: SpecialServiceRequest | null) => string;
};

function aboard(flight: Flight, cabin: FlightCabin, loadsheets: Loadsheets): ManifestPassenger[] | null {
  if (flight.serviceType === FlightServiceType.Cargo) {
    return loadsheets.preliminary === null && loadsheets.final === null ? null : [];
  }

  return cabin.status === "ready" ? cabin.manifest.passengers : null;
}

export function PreflightBriefing({ documentHref }: Props) {
  const { flight, loadsheets, groundHandling } = useTrackedFlight();
  const destinationWeather = useAirportWeather(flight?.destinationAirport.id ?? null);
  const cabin = useFlightCabin(flight);

  if (flight === null) {
    return null;
  }

  const { destinationAirport } = flight;
  const boarding = groundHandling[GroundHandlingService.Boarding];
  const passengers = aboard(flight, cabin, loadsheets);

  return (
    <BriefingColumns>
      <BriefingColumn wide>
        <BriefingAirportCard end="departure" />
        {passengers !== null && (
          <PassengersSummaryCard
            serviceType={flight.serviceType}
            loadsheets={loadsheets}
            passengers={passengers}
            href={documentHref(BriefingDocument.Pil)}
          />
        )}
        <BriefingCrewCard flight={flight} href={documentHref(BriefingDocument.Crew)} />
      </BriefingColumn>
      <BriefingColumn>
        {boarding !== undefined && <GroundHandlingCard handling={boarding} serviceType={flight.serviceType} />}
        <FuelAndLoadsheetPanel
          flightId={flight.id}
          serviceType={flight.serviceType}
          preliminary={loadsheets.preliminary}
          final={loadsheets.final}
          fuel={<BriefingFuelCard flight={flight} loadsheets={loadsheets} href={documentHref(BriefingDocument.Fuel)} />}
          arrangement="cards"
        />
        <AirportWeatherCard
          city={destinationAirport.city.name}
          icaoCode={destinationAirport.icaoCode}
          libraryHref={`/airports-library/${destinationAirport.id}`}
          weather={destinationWeather}
        />
      </BriefingColumn>
    </BriefingColumns>
  );
}
