import type { SpecialServiceRequest } from "~/features/flight/model/flight.model";

export type SpecialPassengerGroup = {
  ssr: SpecialServiceRequest;
  seats: string[];
  remarks: string[];
};
