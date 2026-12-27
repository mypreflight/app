import { Tooltip } from "flowbite-react";
import React from "react";
import type { IconType } from "react-icons";
import { Link, type LinkProps } from "react-router";
import { twMerge } from "tailwind-merge";
import { CountBadge } from "~/shared/ui/Display/CountBadge";

type Props = {
  label: string;
  isCurrent: boolean;
  to?: string;
  onClick?: () => void;
  icon?: IconType;
  code?: string;
  badge?: number;
  /** One short word at the end of the row, such as "Now". */
  mark?: string;
  unavailableReason?: string;
  state?: LinkProps["state"];
  replace?: boolean;
};

const ROW =
  "flex w-full min-w-0 items-center gap-3 rounded-xl px-3 text-start text-sm leading-5 transition-[color,background-color,scale] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 motion-reduce:transition-none";
const IDLE =
  "cursor-pointer text-gray-500 hover:bg-indigo-50 hover:text-indigo-600 active:scale-[0.96] active:bg-indigo-100 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white dark:active:bg-gray-700";
const CURRENT =
  "cursor-pointer bg-indigo-100 font-semibold text-indigo-600 hover:bg-indigo-200 active:scale-[0.96] active:bg-indigo-300 dark:bg-gray-800 dark:text-white dark:hover:bg-gray-700 dark:active:bg-gray-700";
const UNAVAILABLE = "cursor-not-allowed text-gray-400 dark:text-gray-600";

export function SideMenuRow({
  label,
  isCurrent,
  to,
  onClick,
  icon: Icon,
  code,
  badge,
  mark,
  unavailableReason,
  state,
  replace = false,
}: Props) {
  const padding = Icon === undefined && code === undefined ? "py-1.5" : "py-2";
  const content = (
    <>
      {Icon && <Icon size={18} className="shrink-0" aria-hidden={true} />}
      {code && <span className="w-8 shrink-0 font-mono font-semibold text-gray-900 dark:text-white">{code}</span>}
      <span
        className={twMerge(
          "min-w-0",
          code !== undefined && "truncate",
          mark !== undefined && "-me-2 whitespace-nowrap",
        )}
      >
        {label}
      </span>
      {mark !== undefined && (
        <span className="-me-1 ms-auto shrink-0 text-xs font-semibold text-indigo-600 dark:text-indigo-300">
          {mark}
        </span>
      )}
      {badge !== undefined && badge > 0 && <CountBadge count={badge} className="ms-auto" />}
    </>
  );

  const className = twMerge(ROW, padding, isCurrent ? CURRENT : IDLE);

  return (
    <li className="flex">
      {unavailableReason !== undefined ? (
        <Tooltip content={unavailableReason} placement="right" theme={{ target: "flex w-full min-w-0" }}>
          <span aria-disabled={true} className={twMerge(ROW, padding, UNAVAILABLE)}>
            {content}
            <span className="sr-only">, {unavailableReason}</span>
          </span>
        </Tooltip>
      ) : to === undefined ? (
        <button type="button" onClick={onClick} className={className}>
          {content}
        </button>
      ) : (
        <Link
          to={to}
          state={state}
          replace={replace}
          viewTransition
          aria-current={isCurrent ? "page" : undefined}
          className={className}
        >
          {content}
        </Link>
      )}
    </li>
  );
}
