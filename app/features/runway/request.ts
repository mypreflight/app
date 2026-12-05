import type { Runway } from "~/features/runway/model/runway.model";

export type CreateRunwayRequest = Omit<Runway, "id" | "airportId">;
export type EditRunwayRequest = CreateRunwayRequest;
export type GetRunwayResponse = Runway;
