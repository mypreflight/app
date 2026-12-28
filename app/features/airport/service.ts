import type {
  AirportMarker,
  AirportOsmProposal,
  AirportOsmPullState,
  AirportOsmPushResult,
  AirportWeatherReport,
  Continent,
  DataQuality,
  ListedAirport,
} from "~/features/airport/model/airport.model";
import { hasOutline } from "~/features/airport/model/calculation/outline.calculation";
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
  private readonly outlines = new Map<string, Coordinates[]>();

  async fetchAll(filters: AirportListFilters = {}) {
    const params = new URLSearchParams({
      ...filters,
    });
    return this.fetchWithAuth<ListedAirport[]>(`/api/v1/airport?${params.toString()}`);
  }

  /** Every airport without its outline, for pickers and pages that look airports up in the whole list. */
  async fetchMarkers() {
    return this.fetchWithAuth<AirportMarker[]>("/api/v1/airport/marker");
  }

  /**
   * One airport's outline, read once a visit. Only an outline is kept: a failed read is tried again, and so is an
   * airport without one, because an import may bring it.
   */
  async fetchOutline(id: string) {
    const kept = this.outlines.get(id);
    if (kept) {
      return kept;
    }

    const { shape } = await this.fetchById(id);
    if (hasOutline(shape)) {
      this.outlines.set(id, shape);
    }

    return shape;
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

  /**
   * Has the API ask for the weather of an airport no flight is using, which nothing else does. It answers at once when
   * that was done lately. When it can't, the weather it already holds is still there to read.
   */
  async bringWeatherUpToDate(airportId: string): Promise<void> {
    await this.fetchWithAuth<string>(`/api/v1/airport/${airportId}/weather/refresh`, { method: "POST" }).catch(
      () => undefined,
    );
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
    this.outlines.delete(id);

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
    this.outlines.delete(airportId);

    return this.fetchWithAuth<AirportOsmPushResult>(`/api/v1/airport/${airportId}/enrich`, {
      body: JSON.stringify({ items }),
      method: "POST",
    });
  }
}
