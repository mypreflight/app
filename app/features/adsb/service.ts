import type { FlightPathElement } from "~/features/flight";
import { AbstractApiService } from "~/shared/api/api.service";

export class AdsbService extends AbstractApiService {
  async getLiveTrack(flightId: string): Promise<FlightPathElement[]> {
    const path = await this.request<FlightPathElement[]>(`/api/v1/flight/${flightId}/live-path`);

    return path.filter((entry) => !(entry.latitude === 0 && entry.longitude === 0));
  }
}
