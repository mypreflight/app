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
    <div className={twMerge(TINTED_TILE, "min-h-0 gap-2 px-3 py-2 [@container(min-height:46rem)]:py-3", className)}>
      <div className={twMerge("flex shrink-0 items-center gap-2", controls !== undefined && "min-h-6")}>
        <h3 className="shrink-0 text-xs font-semibold text-gray-900 dark:text-white">{title}</h3>
        {scale !== undefined && <span className={twMerge(TINTED_MUTED, "min-w-0 truncate")}>{scale}</span>}
        {controls !== undefined && <span className="ms-auto shrink-0">{controls}</span>}
      </div>
      {children}
    </div>
  );
}
