import type { ChangeRequest, ChangeRequestDetail } from "~/features/change-request/model/changeRequest.model";

export function canDecideChangeRequest(request: ChangeRequest): boolean {
  return request.isPending;
}

export function canApplyChangeRequest(detail: ChangeRequestDetail, deletedReferences: string[]): boolean {
  return !detail.isTargetGone && deletedReferences.length === 0;
}
