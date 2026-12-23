import type {
  CorrectableGroundDetail,
  GroundDetailPullState,
  GroundPosition,
  GroundSection,
} from "~/features/ground-detail/model/groundDetail.model";
import { AbstractAuthorizedApiService } from "~/shared/api/api.service";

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
