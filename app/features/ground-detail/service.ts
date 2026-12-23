import type {
  CorrectableGroundDetail,
  GroundDetail,
  GroundDetailPullState,
  GroundPosition,
  GroundSection,
} from "~/features/ground-detail/model/groundDetail.model";
import { AbstractApiService, AbstractAuthorizedApiService } from "~/shared/api/api.service";

export class GroundDetailService extends AbstractAuthorizedApiService {
  async fetchByAirport(airportId: string) {
    return this.fetchWithAuth<CorrectableGroundDetail>(`/api/v1/airport/${airportId}/ground-detail`);
  }

  async startPull(airportId: string) {
    return this.fetchWithAuth<GroundDetailPullState>(`/api/v1/airport/${airportId}/ground-detail/pull`, {
      method: "POST",
    });
  }

  async fetchPull(airportId: string) {
    return this.fetchWithAuth<GroundDetailPullState>(`/api/v1/airport/${airportId}/ground-detail/pull`);
  }

  async correct(airportId: string, section: GroundSection, elementId: string, lines: GroundPosition[][]) {
    await this.fetchWithAuth<void>(`/api/v1/airport/${airportId}/ground-detail/correction`, {
      body: JSON.stringify({ section, elementId, lines }),
      method: "PUT",
    });
  }

  async removeCorrection(airportId: string, correctionId: string) {
    await this.fetchWithAuth<void>(`/api/v1/airport/${airportId}/ground-detail/correction/${correctionId}`, {
      method: "DELETE",
    });
  }
}

export class PublicGroundDetailService extends AbstractApiService {
  async fetchMap(airportId: string): Promise<GroundDetail> {
    const response = await fetch(`${this.host}/api/v1/airport/${airportId}/ground-map`);
    if (!response.ok) throw new Error(`The ground map answered ${response.status}`);
    return (await response.json()) as GroundDetail;
  }
}
