import type { ReactNode } from "react";
import { twMerge } from "tailwind-merge";

type Props = {
  children: ReactNode;
  count?: number;
  className?: string;
};

export function LivePanelHeading({ children, count, className }: Props) {
  return (
    <h2
      className={twMerge(
        "px-2 pt-3.5 pb-1.5 text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400",
        className,
      )}
    >
      {children}
      {count !== undefined && (
        <span className="ml-1.5 font-medium tracking-normal tabular-nums">{count.toLocaleString("en-GB")}</span>
      )}
    </h2>
  );
}
