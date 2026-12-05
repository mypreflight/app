import React, { type ReactNode } from "react";
import { FigureLabel } from "~/shared/ui/Display/FigureLabel";

type Props = {
  label: string;
  value: ReactNode;
  mono?: boolean;
};

export function DataField({ label, value, mono = false }: Props) {
  return (
    <div className="border-b border-gray-100 dark:border-gray-800 pb-1.5">
      <FigureLabel>{label}</FigureLabel>
      <div className={`text-sm font-bold text-gray-900 dark:text-gray-100 ${mono ? "font-mono" : ""}`}>{value}</div>
    </div>
  );
}
