import React from "react";
import { twMerge } from "tailwind-merge";
import { DebriefPart } from "~/features/debrief/model/debrief.model";
import { TINTED_MUTED } from "~/shared/ui/Layout/tintedCardLayout";

export type DebriefPartOption = {
  part: DebriefPart;
  isRecorded: boolean;
  absence: string;
};

const LABELS: Record<DebriefPart, string> = {
  [DebriefPart.Takeoff]: "Takeoff",
  [DebriefPart.Landing]: "Landing",
};

type Props = {
  options: DebriefPartOption[];
  active: DebriefPart;
  onChange: (part: DebriefPart) => void;
};

export function DebriefPartSwitch({ options, active, onChange }: Props) {
  const missing = options.find(({ isRecorded }) => !isRecorded);

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
      <fieldset
        aria-label="Part of the flight"
        className="inline-flex shrink-0 gap-0.5 rounded-lg border border-gray-200 bg-white p-0.5 dark:border-gray-800 dark:bg-gray-900"
      >
        {options.map(({ part, isRecorded }) => (
          <button
            key={part}
            type="button"
            aria-pressed={part === active}
            disabled={!isRecorded}
            onClick={() => onChange(part)}
            className={twMerge(
              "cursor-pointer rounded-md px-2.5 py-1 text-xs font-bold uppercase tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:text-gray-400 pointer-coarse:min-h-11 dark:disabled:text-gray-600",
              part === active
                ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
                : "text-gray-600 enabled:hover:text-gray-900 dark:text-gray-400 dark:enabled:hover:text-gray-200",
            )}
          >
            {LABELS[part]}
          </button>
        ))}
      </fieldset>
      {missing !== undefined && (
        <span className={TINTED_MUTED}>
          {LABELS[missing.part]} {missing.absence}
        </span>
      )}
    </div>
  );
}
