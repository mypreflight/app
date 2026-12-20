import React from "react";
import { useNow } from "~/shared/hooks/useNow";
import { MONTHS_SHORT_UPPER } from "~/shared/lib/date";
import { padZero } from "~/shared/lib/time";

const SECOND_MS = 1000;

export function RailClock() {
  const now = useNow(SECOND_MS);

  return (
    <time
      dateTime={now.toISOString()}
      title="Coordinated Universal Time"
      className="flex flex-col items-center font-mono leading-none tabular-nums"
    >
      <span className="text-[0.8125rem] font-bold text-gray-900 dark:text-white">
        {padZero(now.getUTCHours())}:{padZero(now.getUTCMinutes())}
        <span className="ms-px text-[0.6875rem] font-semibold text-gray-500 dark:text-gray-400">z</span>
      </span>
      <span className="mt-1 text-[0.625rem] tracking-wide text-gray-500 dark:text-gray-400">
        {padZero(now.getUTCDate())} {MONTHS_SHORT_UPPER[now.getUTCMonth()]}
      </span>
    </time>
  );
}
