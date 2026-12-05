import type { CabinClass } from "~/features/cabin-layout/model/cabinLayout.model";
import type { ManifestPassenger, SpecialServiceRequest } from "~/features/flight/model/flight.model";

export type RequestedService = ManifestPassenger & { ssr: SpecialServiceRequest };

export type RequestCount = { request: SpecialServiceRequest; count: number };

export type CabinCount = { cabin: CabinClass; count: number };

export type CabinShare = CabinCount & { share: number; change: number | null };

export type PassengerLoad = { passengers: number; change: number | null; cabins: CabinShare[] };
