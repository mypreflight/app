import type { DelayReport, DelayRequest } from "~/features/delay/model/delay.model";

export function canFileDelayReport(delayRequest: DelayRequest | null): boolean {
  return delayRequest !== null && !delayRequest.isSettled && delayRequest.unallocatedMinutes > 0;
}

export function canChangeDelayReport(report: DelayReport): boolean {
  return report.isPending;
}
