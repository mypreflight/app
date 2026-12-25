import React from "react";
import type { DelayRequest } from "~/features/delay/model/delay.model";

type Props = {
  delayRequest: DelayRequest;
};

export function DelayMinutesCell({ delayRequest: { totalDelayMinutes, unallocatedMinutes } }: Props) {
  return (
    <span className="block min-w-0 tabular-nums">
      <span className="block font-semibold text-gray-900 dark:text-white">
        <span className="font-mono">{totalDelayMinutes}</span> min
      </span>
      {unallocatedMinutes > 0 ? (
        <span className="block truncate text-xs/4 font-semibold text-amber-700 dark:text-amber-400">
          {unallocatedMinutes} min unallocated
        </span>
      ) : (
        <span className="block truncate text-xs/4 text-gray-500 dark:text-gray-400">All allocated</span>
      )}
    </span>
  );
}
