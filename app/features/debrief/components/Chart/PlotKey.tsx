import React from "react";

type Props = {
  children: React.ReactNode;
  isBand?: boolean;
};

export function PlotKey({ children, isBand = false }: Props) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-300">
      <svg width={18} height={10} aria-hidden={true}>
        {isBand ? (
          <rect width={18} height={10} className="fill-gray-500/25 dark:fill-gray-400/25" />
        ) : (
          <path d="M0 5H18" strokeWidth={1.5} strokeDasharray="5 4" className="stroke-gray-400 dark:stroke-gray-500" />
        )}
      </svg>
      {children}
    </span>
  );
}
