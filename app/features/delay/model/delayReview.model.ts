import type { DelayRequest } from "~/features/delay/model/delay.model";
import type { Flight } from "~/features/flight/model/flight.model";

export type DelayReview = {
  delayRequest: DelayRequest;
  flight: Flight;
};
