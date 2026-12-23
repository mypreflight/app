import type { ProfileRecording } from "~/features/debrief/model/debrief.model";
import { parseProfileRecording } from "~/features/debrief/model/mapper/profileRecording.mapper";
import type { ApiProfileChunk } from "~/features/debrief/request";
import { AbstractAuthorizedApiService } from "~/shared/api/api.service";

export class DebriefService extends AbstractAuthorizedApiService {
  async fetchRecording(flightId: string): Promise<ProfileRecording> {
    return parseProfileRecording(
      await this.fetchWithAuth<ApiProfileChunk[]>(`/api/v1/flight/${flightId}/profile-recording`),
    );
  }
}
