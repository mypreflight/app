import React, { memo } from "react";
import { twMerge } from "tailwind-merge";
import { GroundCorrectionStatus } from "~/features/ground-detail/model/groundDetail.model";
import type { GroundItem } from "~/features/ground-detail/model/groundItem.model";

type Props = {
  items: GroundItem[];
  selectedKey: string | null;
  isLocked: boolean;
  onSelect: (key: string) => void;
};

const STATUS_NOTES: Record<GroundCorrectionStatus, string> = {
  [GroundCorrectionStatus.Current]: "Moved",
  [GroundCorrectionStatus.Changed]: "Moved, redrawn since",
  [GroundCorrectionStatus.Gone]: "No longer mapped",
};

export const GroundElementList = memo(function GroundElementList({ items, selectedKey, isLocked, onSelect }: Props) {
  return (
    <ul className="max-h-96 overflow-y-auto overscroll-contain rounded-xl border border-gray-200 bg-white lg:max-h-[24rem] dark:border-gray-800 dark:bg-gray-900">
      {items.map(({ key, label, detail, correction }) => {
        const isSelected = key === selectedKey;

        return (
          <li
            key={key}
            className="border-b border-gray-100 [contain-intrinsic-size:auto_3.25rem] [content-visibility:auto] last:border-b-0 dark:border-gray-800/60"
          >
            <button
              type="button"
              aria-pressed={isSelected}
              disabled={isLocked && !isSelected}
              onClick={() => onSelect(key)}
              className={twMerge(
                "flex w-full cursor-pointer items-center justify-between gap-3 px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-50",
                isSelected
                  ? "bg-indigo-50 dark:bg-indigo-950"
                  : "enabled:hover:bg-gray-50 dark:enabled:hover:bg-gray-800/60",
              )}
            >
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-gray-900 dark:text-gray-100">{label}</span>
                {detail !== null && (
                  <span className="block truncate text-xs text-gray-500 dark:text-gray-400">{detail}</span>
                )}
              </span>
              {correction !== null && (
                <span
                  className={twMerge(
                    "shrink-0 text-xs font-medium",
                    correction.status === GroundCorrectionStatus.Current
                      ? "text-gray-600 dark:text-gray-300"
                      : "text-amber-700 dark:text-amber-400",
                  )}
                >
                  {STATUS_NOTES[correction.status]}
                </span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
});
