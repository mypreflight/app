import React from "react";
import { LuPin } from "react-icons/lu";
import { Link } from "react-router";
import { AirportShapeFrame } from "~/features/airport/components/Airport/AirportShapeFrame";
import type { PinnedAirport } from "~/features/airport/hooks/usePinnedAirports";

type AirportRoleBadge = {
  short: string;
  full: string;
};

type Props = {
  airport: PinnedAirport;
  role: AirportRoleBadge | null;
  onUnpin: () => void;
};

export function PinnedAirportCard({ airport, role, onUnpin }: Props) {
  const unpinLabel = `Unpin ${airport.iataCode}`;

  return (
    <li className="group/card relative flex h-15 shrink-0 snap-start items-center gap-2.5 rounded-xl border border-gray-200 bg-white px-2.5 transition-colors duration-150 hover:bg-gray-50 has-focus-visible:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:hover:bg-gray-800/60 dark:has-focus-visible:bg-gray-800/60">
      <span className="relative size-9 shrink-0">
        <span className="absolute inset-0 transition-opacity duration-150 group-hover/card:opacity-0 group-has-focus-visible/card:opacity-0 pointer-coarse:opacity-0">
          <AirportShapeFrame shape={airport.shape} />
        </span>
        <button
          type="button"
          onClick={onUnpin}
          aria-label={unpinLabel}
          title={unpinLabel}
          className="absolute inset-0 z-10 flex cursor-pointer items-center justify-center rounded-md bg-indigo-100 text-indigo-600 opacity-0 transition-opacity duration-150 group-hover/card:opacity-100 group-has-focus-visible/card:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 pointer-coarse:opacity-100 dark:bg-indigo-500/20 dark:text-indigo-300"
        >
          <LuPin className="size-4 fill-current" aria-hidden={true} />
        </button>
      </span>
      <span className="flex flex-col gap-0.5">
        <span className="flex items-center gap-1.5">
          <Link
            to={`/airports-library/${airport.id}`}
            viewTransition
            aria-label={`${airport.iataCode}, ${airport.name}`}
            className="font-mono text-sm font-bold text-gray-900 after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-indigo-500 dark:text-white"
          >
            {airport.iataCode}
          </Link>
          <span className="text-xs text-gray-300 dark:text-gray-600" aria-hidden={true}>
            •
          </span>
          <span className="font-mono text-xs text-gray-500 dark:text-gray-400">{airport.icaoCode}</span>
          {role !== null && (
            <span className="ms-auto flex ps-3">
              <span
                title={role.full}
                className="inline-flex items-center rounded-full bg-gray-100 px-1.5 text-[0.6875rem] leading-4 font-bold tracking-wide text-gray-600 dark:bg-gray-800 dark:text-gray-300"
              >
                <span aria-hidden={true}>{role.short}</span>
                <span className="sr-only">{role.full}</span>
              </span>
            </span>
          )}
        </span>
        <span className="whitespace-nowrap text-sm text-gray-700 dark:text-gray-200" aria-hidden={true}>
          {airport.name}
        </span>
      </span>
    </li>
  );
}
