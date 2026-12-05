import type { ChangeRequestResource } from "~/features/change-request/model/changeRequest.model";

export enum QueueTab {
  Pending = "pending",
  Decided = "decided",
}

export type QueueView = {
  tab: QueueTab;
  kind: ChangeRequestResource | null;
};
