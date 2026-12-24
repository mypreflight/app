import type {
  AirportOsmProposal,
  AirportOsmPullState,
  AirportOsmPushResult,
  AirportWeatherReport,
  Continent,
  DataQuality,
} from "~/features/airport/model/airport.model";
import type { AirportClosures } from "~/features/airport/model/closure.model";
import type { AirportDataChange } from "~/features/airport/model/dataChange.model";
import { NEAREST_AIRPORTS_LIMIT, type NearestAirport } from "~/features/airport/model/nearestAirport.model";
import type {
  CreateAirportRequest,
  EditAirportRequest,
  GetAirportResponse,
  ImportAirportRequest,
} from "~/features/airport/request";
import type { Notam } from "~/features/notam";
import { AbstractAuthorizedApiService } from "~/shared/api/api.service";
import type { Coordinates } from "~/shared/models/coordinates";

type AirportListFilters = {
  continent?: Continent;
  dataQuality?: DataQuality;
};

/** An API older than the closures sends none, and a map that needs them would fail to draw. */
const NOTHING_CLOSED: Pick<AirportWeatherReport, "closures" | "hasUnreadClosures"> = {
  closures: [],
  hasUnreadClosures: false,
};

export class AirportService extends AbstractAuthorizedApiService {
  async fetchAll(filters: AirportListFilters = {}) {
    const params = new URLSearchParams({
      ...filters,
    });
    return this.fetchWithAuth<GetAirportResponse[]>(`/api/v1/airport?${params.toString()}`);
  }

  async fetchNearest(point: Coordinates, limit: number = NEAREST_AIRPORTS_LIMIT) {
    const params = new URLSearchParams({
      latitude: String(point.latitude),
      longitude: String(point.longitude),
      limit: String(limit),
    });
    return this.fetchWithAuth<NearestAirport[]>(`/api/v1/airport/nearest?${params.toString()}`);
  }

  async fetchById(id: string) {
    return this.fetchWithAuth<GetAirportResponse>(`/api/v1/airport/${id}`);
  }

  async fetchWeather(airportId: string) {
    const reports = await this.fetchWithAuth<AirportWeatherReport[]>(`/api/v1/airport/${airportId}/weather?source=all`);

    return reports.map((report) => ({ ...NOTHING_CLOSED, ...report }));
  }

  async fetchNotams(airportId: string) {
    return this.fetchWithAuth<Notam[]>(`/api/v1/airport/${airportId}/notam`);
  }

  async fetchDataChanges(airportId: string) {
    return this.fetchWithAuth<AirportDataChange[]>(`/api/v1/airport/${airportId}/data-change`);
  }

  async fetchClosures(airportId: string) {
    return this.fetchWithAuth<AirportClosures>(`/api/v1/airport/${airportId}/closure`);
  }

  async createNew(airport: CreateAirportRequest) {
    return this.fetchWithAuth<GetAirportResponse>("/api/v1/airport", {
      body: JSON.stringify(airport),
      method: "POST",
    });
  }

  async importByIataCode(request: ImportAirportRequest) {
    return this.fetchWithAuth<GetAirportResponse>("/api/v1/airport/import", {
      body: JSON.stringify(request),
      method: "POST",
    });
  }

  async update(id: string, airport: EditAirportRequest) {
    return this.fetchWithAuth<GetAirportResponse>(`/api/v1/airport/${id}`, {
      body: JSON.stringify(airport),
      method: "PATCH",
    });
  }

  async startOpenStreetMapPull(airportId: string) {
    return this.fetchWithAuth<AirportOsmPullState>(`/api/v1/airport/${airportId}/enrich/pull`, { method: "POST" });
  }

  async fetchOpenStreetMapPull(airportId: string) {
    return this.fetchWithAuth<AirportOsmPullState>(`/api/v1/airport/${airportId}/enrich/pull`);
  }

  async fetchOpenStreetMapProposal(airportId: string) {
    return this.fetchWithAuth<AirportOsmProposal>(`/api/v1/airport/${airportId}/enrich`);
  }

  async pushOpenStreetMapProposal(airportId: string, items: string[]) {
    return this.fetchWithAuth<AirportOsmPushResult>(`/api/v1/airport/${airportId}/enrich`, {
      body: JSON.stringify({ items }),
      method: "POST",
    });
  }
}
