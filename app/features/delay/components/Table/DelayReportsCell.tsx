import React from "react";
import { translateDelayReasonCode } from "~/features/delay/i18n";
import { reportsToShow } from "~/features/delay/model/calculation/delayTable.calculation";
import type { DelayReview } from "~/features/delay/model/delayReview.model";
import { StatusDot } from "~/shared/ui/DataTable/StatusDot";

type Props = {
  review: DelayReview;
};

function decisionsOf({ delayRequest }: DelayReview): string {
  const accepted = delayRequest.reports.filter(({ isAccepted }) => isAccepted).length;
  const rejected = delayRequest.reports.filter(({ isRejected }) => isRejected).length;
  const parts = [accepted > 0 ? `${accepted} accepted` : null, rejected > 0 ? `${rejected} rejected` : null];

  return parts.filter((part) => part !== null).join(", ") || "No reports";
}

export function DelayReportsCell({ review }: Props) {
  const waiting = review.delayRequest.pendingReports.length;
  const reasons = [...new Set(reportsToShow(review).map(({ reasonCode }) => translateDelayReasonCode(reasonCode)))];

  return (
    <span className="block min-w-0">
      <span className="flex items-center gap-2 text-gray-900 dark:text-white">
        <StatusDot tone={waiting > 0 ? "amber" : "green"} />
        {waiting > 0 ? `${waiting} to decide` : decisionsOf(review)}
      </span>
      <span className="ms-4 block truncate text-xs/4 text-gray-500 dark:text-gray-400">{reasons.join(", ")}</span>
    </span>
  );
}
