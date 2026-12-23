import React from "react";
import { LuCircleEqual } from "react-icons/lu";
import { twMerge } from "tailwind-merge";

const UNCHANGED = "No change from the preliminary loadsheet";

const SIZES = {
  lead: { text: "text-sm", icon: "size-4" },
  tile: { text: "text-xs", icon: "size-3.5" },
};

type Props = {
  value: number;
  format?: (amount: number) => string;
  unit?: string;
  less?: "fewer" | "less";
  size?: keyof typeof SIZES;
};

export function LoadsheetChange({ value, format = String, unit, less = "less", size = "lead" }: Props) {
  const { text, icon } = SIZES[size];

  if (value === 0) {
    return (
      <span title={UNCHANGED} className="inline-flex self-center text-gray-300 dark:text-gray-600">
        <LuCircleEqual aria-hidden={true} className={icon} />
        <span className="sr-only">{UNCHANGED}</span>
      </span>
    );
  }

  const more = value > 0;
  const amount = format(Math.abs(value));
  const spoken = unit === undefined ? amount : `${amount} ${unit}`;

  return (
    <span
      className={twMerge(
        "font-mono font-semibold tabular-nums",
        text,
        more ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400",
      )}
    >
      <span aria-hidden={true}>{`${more ? "+" : "−"}${amount}`}</span>
      <span className="sr-only">{`${spoken} ${more ? "more" : less} than the preliminary loadsheet`}</span>
    </span>
  );
}
