import React from "react";
import { twMerge } from "tailwind-merge";
import { OperatorFin, operatorFinUrl } from "~/features/operator/components/OperatorFin";
import type { OperatorFinIdentity } from "~/features/operator/model/operator.model";

type Props = {
  pressed: boolean;
  title: string;
  operator: OperatorFinIdentity | null;
  onClick: () => void;
};

export function AirlineChip({ pressed, title, operator, onClick }: Props) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      title={title}
      onClick={onClick}
      className={twMerge(
        "inline-flex h-[30px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 font-mono text-xs font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 motion-reduce:transition-none dark:focus-visible:ring-indigo-400",
        pressed
          ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-indigo-200"
          : "border-gray-200 bg-white text-gray-600 hover:border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:border-gray-600",
      )}
    >
      {operator !== null && operatorFinUrl(operator.icaoCode) !== undefined && (
        <span aria-hidden={true} className="flex h-3.5 w-4 items-center justify-center">
          <OperatorFin operator={operator} />
        </span>
      )}
      {operator === null ? "All" : operator.iataCode}
    </button>
  );
}
