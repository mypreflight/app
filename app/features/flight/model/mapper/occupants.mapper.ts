import { FlightServiceType } from "~/features/flight/model/flight.model";

export function occupantsLabel(serviceType: FlightServiceType): string {
  return serviceType === FlightServiceType.Cargo ? "Supernumeraries" : "Passengers";
}

export function occupantsCount(serviceType: FlightServiceType, count: number): string {
  const cargo = serviceType === FlightServiceType.Cargo;

  if (count === 1) {
    return cargo ? "1 supernumerary" : "1 passenger";
  }

  return `${count} ${cargo ? "supernumeraries" : "passengers"}`;
}
