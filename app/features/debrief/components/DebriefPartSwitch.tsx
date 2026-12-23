import React from "react";
import { LuPlaneLanding, LuPlaneTakeoff } from "react-icons/lu";
import { twMerge } from "tailwind-merge";
import { DebriefPart } from "~/features/debrief/model/debrief.model";

export type DebriefPartOption = {
  part: DebriefPart;
  airport: string;
  runway: string | null;
  isRecorded: boolean;
  absence: string;
};

const PARTS = {
  [DebriefPart.Takeoff]: { label: "Takeoff", icon: LuPlaneTakeoff },
  [DebriefPart.Landing]: { label: "Landing", icon: LuPlaneLanding },
};

type Props = {
  options: DebriefPartOption[];
  active: DebriefPart;
  onChange: (part: DebriefPart) => void;
};

export function DebriefPartSwitch({ options, active, onChange }: Props) {
  return (
    <fieldset className="grid grid-cols-2 overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
      <legend className="sr-only">Part of the flight</legend>
      {options.map(({ part, airport, runway, isRecorded, absence }, index) => {
        const { label, icon: Icon } = PARTS[part];
        const isActive = part === active;

        return (
          <button
            key={part}
            type="button"
            aria-pressed={isActive}
            disabled={!isRecorded}
            onClick={() => onChange(part)}
            className={twMerge(
              "flex min-w-0 cursor-pointer items-center gap-3 px-4 py-3 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 disabled:cursor-not-allowed dark:focus-visible:ring-indigo-400",
              index > 0 && "border-s border-gray-200 dark:border-gray-800",
              isActive
                ? "bg-indigo-50 dark:bg-indigo-500/15"
                : "enabled:hover:bg-gray-50 dark:enabled:hover:bg-gray-800",
            )}
          >
            <Icon
              aria-hidden={true}
              className={twMerge(
                "size-5 shrink-0",
                isActive ? "text-indigo-700 dark:text-indigo-300" : "text-gray-500 dark:text-gray-400",
              )}
            />
            <span className="min-w-0">
              <span
                className={twMerge(
                  "block text-sm font-semibold",
                  isActive ? "text-indigo-700 dark:text-indigo-300" : "text-gray-900 dark:text-gray-100",
                  !isRecorded && "text-gray-500 dark:text-gray-400",
                )}
              >
                {label}
              </span>
              <span className="block truncate text-xs text-gray-600 dark:text-gray-400">
                {isRecorded ? (
                  <>
                    <span className="font-mono">{airport}</span>
                    {runway !== null && (
                      <>
                        , runway <span className="font-mono">{runway}</span>
                      </>
                    )}
                  </>
                ) : (
                  absence
                )}
              </span>
            </span>
          </button>
        );
      })}
    </fieldset>
  );
}
