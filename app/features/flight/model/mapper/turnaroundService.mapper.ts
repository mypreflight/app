import { type FlightEvent, FlightEventType } from "~/features/flight/model/flight.model";
import {
  TurnaroundService,
  type TurnaroundServiceChange,
  TurnaroundServiceState,
} from "~/features/flight/model/turnaroundService.model";

export function turnaroundServiceChangeOf(event: FlightEvent): TurnaroundServiceChange | null {
  if (event.type !== FlightEventType.TurnaroundServiceWasChanged) {
    return null;
  }

  const service = Object.values(TurnaroundService).find((candidate) => candidate === event.payload.service);
  const state = Object.values(TurnaroundServiceState).find((candidate) => candidate === event.payload.state);
  const operator = event.payload.operator;

  if (service === undefined || state === undefined) {
    return null;
  }

  return { service, state, operator: typeof operator === "string" && operator.trim() !== "" ? operator : null };
}
