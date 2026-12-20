import type { AirportMarker, ApiLiveFlight } from "~/features/live-map/model/liveMap.model";
import { AbstractApiService } from "~/shared/api/api.service";

export class PublicLiveMapService extends AbstractApiService {
  async fetchLiveFlights(): Promise<ApiLiveFlight[]> {
    return this.request<ApiLiveFlight[]>("/api/v1/live-flight");
  }

  async fetchAirportMarkers(): Promise<AirportMarker[]> {
    return this.request<AirportMarker[]>("/api/v1/airport/marker");
  }
}
