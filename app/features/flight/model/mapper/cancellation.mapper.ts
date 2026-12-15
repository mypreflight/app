import type { CancelFlightFormData } from "~/features/flight/form";
import { CancelledLegChoice, type FlightCancellation } from "~/features/flight/model/cancellation.model";
import type { ApiFlightCancellationResponse, CancelFlightRequest } from "~/features/flight/request";

export function parseFlightCancellation(response: ApiFlightCancellationResponse): FlightCancellation {
  return { ...response, cancelledAt: new Date(response.cancelledAt) };
}

export function cancelFlightFormDataToRequest(values: CancelFlightFormData): CancelFlightRequest | null {
  if (values.reason === "") {
    return null;
  }

  const note = values.note.trim();

  return {
    reason: values.reason,
    note: note === "" ? null : note,
    flyAgain: values.choice === CancelledLegChoice.FlyAgain,
  };
}
