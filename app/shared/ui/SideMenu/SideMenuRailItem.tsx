import React, { type MouseEvent } from "react";
import type { IconType } from "react-icons";
import { Link } from "react-router";
import { twMerge } from "tailwind-merge";
import { CountBadge } from "~/shared/ui/Display/CountBadge";

type Props = {
  label: string;
  icon: IconType;
  to: string | null;
  isOpen: boolean;
  badge?: number;
  mono?: boolean;
  unavailableReason?: string;
  controls?: string;
  isExpanded?: boolean;
  onClick: (event: MouseEvent<HTMLAnchorElement>) => void;
};

const ITEM =
  "group/rail flex w-14 flex-col items-center gap-1 rounded-xl pb-0.5 text-[0.6875rem] leading-3.5 font-medium focus-visible:outline-none";
const PILL =
  "relative flex h-8 w-11 items-center justify-center rounded-xl transition-[color,background-color,scale] duration-150 ease-out group-focus-visible/rail:ring-2 group-focus-visible/rail:ring-indigo-500 motion-reduce:transition-none";
const IDLE_ITEM = "text-gray-500 dark:text-gray-400";
const IDLE_PILL =
  "group-hover/rail:bg-indigo-50 group-hover/rail:text-indigo-600 group-active/rail:scale-[0.96] group-active/rail:bg-indigo-100 dark:group-hover/rail:bg-gray-800 dark:group-hover/rail:text-white";
const OPEN_ITEM = "font-semibold text-indigo-600 dark:text-white";
const OPEN_PILL = "bg-indigo-100 text-indigo-600 group-active/rail:scale-[0.96] dark:bg-gray-800 dark:text-white";

export function SideMenuRailItem({
  label,
  icon: Icon,
  to,
  isOpen,
  badge,
  mono = false,
  unavailableReason,
  controls,
  isExpanded,
  onClick,
}: Props) {
  const content = (
    <>
      <span className={twMerge(PILL, to === null ? undefined : isOpen ? OPEN_PILL : IDLE_PILL)}>
        <Icon size={20} aria-hidden={true} />
        {badge !== undefined && badge > 0 && (
          <CountBadge count={badge} size="sm" className="absolute -end-1 -top-1 ring-2 ring-white dark:ring-gray-900" />
        )}
      </span>
      <span className={twMerge("max-w-full truncate", mono && "font-mono")}>{label}</span>
    </>
  );

  if (to === null) {
    return (
      <span
        aria-disabled={true}
        title={unavailableReason}
        className={twMerge(ITEM, "text-gray-300 dark:text-gray-600")}
      >
        {content}
      </span>
    );
  }

  return (
    <Link
      to={to}
      replace
      viewTransition
      onClick={onClick}
      aria-current={isOpen ? "page" : undefined}
      aria-controls={controls}
      aria-expanded={isExpanded}
      className={twMerge(ITEM, isOpen ? OPEN_ITEM : IDLE_ITEM)}
    >
      {content}
    </Link>
  );
}
