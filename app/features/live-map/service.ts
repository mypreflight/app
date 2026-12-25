import type { Airport, AirportMarker } from "~/features/airport/model/airport.model";
import type { ApiLiveFlight, ApiRecentFlight } from "~/features/live-map/model/liveMap.model";
import { AbstractApiService } from "~/shared/api/api.service";

export class PublicLiveMapService extends AbstractApiService {
  async fetchLiveFlights(): Promise<ApiLiveFlight[]> {
    return this.request<ApiLiveFlight[]>("/api/v1/live-flight");
  }

  async fetchRecentFlights(): Promise<ApiRecentFlight[]> {
    return this.request<ApiRecentFlight[]>("/api/v1/live-flight/recent");
  }

  async fetchAirport(airportId: string): Promise<Airport> {
    return this.request<Airport>(`/api/v1/airport/${airportId}`);
  }

  async fetchAirportMarkers(): Promise<AirportMarker[]> {
    return this.request<AirportMarker[]>("/api/v1/airport/marker");
  }
}
