import type {
  CabinLayout,
  CabinLayoutFilters,
  CabinLayoutList,
  CabinLayoutRefreshResult,
  CabinLayoutSyncResult,
  CabinSeatMap,
} from "~/features/cabin-layout/model/cabinLayout.model";
import { AbstractAuthorizedApiService } from "~/shared/api/api.service";

const MOST_PER_REQUEST = 200;

function listQuery(filters: CabinLayoutFilters): string {
  const params = new URLSearchParams();

  if (filters.airlineIata) {
    params.set("airlineIata", filters.airlineIata);
  }
  if (filters.aircraftIata) {
    params.set("aircraftIata", filters.aircraftIata);
  }
  if (filters.retired !== undefined) {
    params.set("retired", String(filters.retired));
  }
  if (filters.limit !== undefined) {
    params.set("limit", String(filters.limit));
  }
  if (filters.offset !== undefined) {
    params.set("offset", String(filters.offset));
  }

  const query = params.toString();
  return query === "" ? "" : `?${query}`;
}

export class CabinLayoutService extends AbstractAuthorizedApiService {
  async list(filters: CabinLayoutFilters = {}) {
    return this.fetchWithAuth<CabinLayoutList>(`/api/v1/cabin-layout${listQuery(filters)}`);
  }

  async fetchCatalogue(): Promise<CabinLayout[]> {
    const first = await this.list({ limit: MOST_PER_REQUEST });
    const offsets = Array.from(
      { length: Math.max(0, Math.ceil(first.total / MOST_PER_REQUEST) - 1) },
      (_, index) => (index + 1) * MOST_PER_REQUEST,
    );
    const rest = await Promise.all(offsets.map((offset) => this.list({ limit: MOST_PER_REQUEST, offset })));

    return [first, ...rest].flatMap(({ items }) => items);
  }

  async fetchById(id: string) {
    return this.fetchWithAuth<CabinLayout>(`/api/v1/cabin-layout/${id}`);
  }

  async fetchSeatMap(id: string) {
    return this.fetchWithAuth<CabinSeatMap>(`/api/v1/cabin-layout/${id}/seat-map`);
  }

  async sync() {
    return this.fetchWithAuth<CabinLayoutSyncResult>("/api/v1/cabin-layout/sync", { method: "POST" });
  }

  async refresh(id: string) {
    return this.fetchWithAuth<CabinLayoutRefreshResult>(`/api/v1/cabin-layout/${id}/refresh`, { method: "POST" });
  }
}
