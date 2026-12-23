import React, { type ReactNode } from "react";
import { twMerge } from "tailwind-merge";
import { TINTED_MUTED, TINTED_TILE } from "~/shared/ui/Layout/tintedCardLayout";

type Props = {
  title: string;
  scale?: string;
  controls?: ReactNode;
  className?: string;
  children: ReactNode;
};

export function DebriefTile({ title, scale, controls, className, children }: Props) {
  return (
    <div className={twMerge(TINTED_TILE, "min-h-0 gap-1 px-2.5 py-1.5", className)}>
      <div className="flex min-h-6 shrink-0 items-center gap-2">
        <h3 className="shrink-0 text-xs font-semibold text-gray-900 dark:text-white">{title}</h3>
        {scale !== undefined && <span className={twMerge(TINTED_MUTED, "min-w-0 truncate")}>{scale}</span>}
        {controls !== undefined && <span className="ms-auto shrink-0">{controls}</span>}
      </div>
      {children}
    </div>
  );
}
