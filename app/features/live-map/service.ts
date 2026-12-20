import type { AirportMarker, ApiLiveFlight, ApiRecentFlight } from "~/features/live-map/model/liveMap.model";
import { AbstractApiService } from "~/shared/api/api.service";

export class PublicLiveMapService extends AbstractApiService {
  async fetchLiveFlights(): Promise<ApiLiveFlight[]> {
    return this.request<ApiLiveFlight[]>("/api/v1/live-flight");
  }

  async fetchRecentFlights(): Promise<ApiRecentFlight[]> {
    return this.request<ApiRecentFlight[]>("/api/v1/live-flight/recent");
  }

  async fetchAirportMarkers(): Promise<AirportMarker[]> {
    return this.request<AirportMarker[]>("/api/v1/airport/marker");
  }
}
