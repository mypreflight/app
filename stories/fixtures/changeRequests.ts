import {
  ChangeRequestDetail,
  ChangeRequestResource,
  ChangeRequestSource,
  ChangeRequestStatus,
} from "~/features/change-request/model/changeRequest.model";
import type { ApiChangeRequestWithFieldsResponse } from "~/features/change-request/request";

const FRANKFURT = {
  id: "60be9e2c-c8b0-48d5-9a90-168b6786af91",
  icaoCode: "EDDF",
  iataCode: "FRA",
  name: "Frankfurt am Main Airport",
};

const STAND_445 = {
  id: "b6f3506f-f99c-4060-ac25-690d9c330e3e",
  resource: ChangeRequestResource.ParkingPosition,
  targetId: "2f4a6a8d-fb2b-413c-a009-1945bd0472af",
  status: ChangeRequestStatus.Pending,
  decidedBy: null,
  rejectionReason: null,
  decidedAt: null,
  createdAt: "2026-09-15T08:00:00.000Z",
  target: { label: "445", airport: FRANKFURT },
} as const;

const fromGsx: ApiChangeRequestWithFieldsResponse = {
  ...STAND_445,
  changes: { maxWingspan: 36 },
  source: ChangeRequestSource.Gsx,
  requestedBy: null,
  fields: [{ field: "maxWingspan", current: null, proposed: 36 }],
};

const fromCrew: ApiChangeRequestWithFieldsResponse = {
  ...STAND_445,
  id: "291d8720-943e-4f1b-8571-6f56660250c9",
  changes: { fuelingOptions: "hydrant" },
  source: ChangeRequestSource.Crew,
  requestedBy: { id: "fcf6f4bc-290d-43a9-843c-409cd47e143d", name: "Rick Doe" },
  fields: [{ field: "fuelingOptions", current: "truck", proposed: "hydrant" }],
};

export const gsxProposal = new ChangeRequestDetail(fromGsx);
export const crewProposal = new ChangeRequestDetail(fromCrew);
