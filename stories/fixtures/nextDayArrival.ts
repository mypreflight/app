import { type Flight, FlightStatus } from "~/features/flight/model/flight.model";
import { flightFixture } from "./flights";

export function nextDayArrival(): Flight {
  const flight = flightFixture({ status: FlightStatus.InCruise, route: "longHaul" });
  const at = (time: string) => new Date(`2026-12-${time}:00.000Z`);
  const estimated = {
    offBlockTime: at("25T21:48"),
    takeoffTime: at("25T22:03"),
    arrivalTime: at("26T06:28"),
    onBlockTime: at("26T06:38"),
  };
  const scheduled = { ...estimated, onBlockTime: at("26T06:28") };

  return Object.assign(flight, { timesheet: { scheduled, estimated, actual: null } });
}
