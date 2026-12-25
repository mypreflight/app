import React from "react";
import { twMerge } from "tailwind-merge";
import type { StatusTone } from "~/shared/ui/DataTable/dataTable.model";

const TONES: Record<StatusTone, string> = {
  gray: "bg-gray-400 dark:bg-gray-500",
  indigo: "bg-indigo-600 dark:bg-indigo-400",
  sky: "bg-sky-600 dark:bg-sky-400",
  green: "bg-green-600 dark:bg-green-400",
  amber: "bg-amber-500 dark:bg-amber-400",
  red: "bg-red-600 dark:bg-red-400",
  hollow: "border-[1.5px] border-gray-500 dark:border-gray-400",
};

type Props = {
  tone: StatusTone;
};

export function StatusDot({ tone }: Props) {
  return <span aria-hidden={true} className={twMerge("size-2 shrink-0 rounded-full", TONES[tone])} />;
}
