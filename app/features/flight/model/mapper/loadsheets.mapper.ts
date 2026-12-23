import type { FlightCrew, FlightLoadsheet } from "~/features/flight/model/flight.model";
import type { ApiFlightLoadsheetResponse } from "~/features/flight/request";

export function parseFlightLoadsheet(response: ApiFlightLoadsheetResponse): FlightLoadsheet {
  return {
    ...response,
    issuedAt: new Date(response.issuedAt),
    finalisedAt: response.finalisedAt === null ? null : new Date(response.finalisedAt),
  };
}

export function crewComplement({ pilots, reliefPilots, cabinCrew }: FlightCrew): string {
  return reliefPilots > 0 ? `${pilots}+${reliefPilots}/${cabinCrew}` : `${pilots}/${cabinCrew}`;
}
