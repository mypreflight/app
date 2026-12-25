import type { KeyboardEvent, Ref } from "react";
import { twMerge } from "tailwind-merge";
import { AirportOutlineAvatar } from "~/features/airport/components/Airport/AirportOutlineAvatar";
import { AirportShapeFrame } from "~/features/airport/components/Airport/AirportShapeFrame";
import type { PinnedAirport } from "~/features/airport/hooks/usePinnedAirports";

export type AirportRoleBadge = {
  short: string;
  full: string;
};

type Props = {
  airport: PinnedAirport;
  flightRole: AirportRoleBadge | null;
  selected: boolean;
  inTabList: boolean;
  panelId: string;
  onSelect: () => void;
  onKeyDown?: (event: KeyboardEvent<HTMLButtonElement>) => void;
  buttonRef?: Ref<HTMLButtonElement>;
};

export function DrawerAirportTab({
  airport,
  flightRole,
  selected,
  inTabList,
  panelId,
  onSelect,
  onKeyDown,
  buttonRef,
}: Props) {
  const label = `${airport.iataCode}, ${airport.name}${flightRole === null ? "" : `, ${flightRole.full}`}`;
  const className = twMerge(
    "airport-drawer-tab relative flex h-15 shrink-0 cursor-pointer snap-start items-center gap-2.5 rounded-xl border border-gray-200 bg-white px-2.5 text-start transition-colors duration-150 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:border-gray-700 dark:bg-gray-900 dark:hover:bg-gray-800/60",
    selected && "hover:bg-white dark:border-gray-800 dark:hover:bg-gray-900",
  );
  const face = <AirportTabFace airport={airport} flightRole={flightRole} />;

  return inTabList ? (
    <button
      ref={buttonRef}
      type="button"
      role="tab"
      aria-selected={selected}
      aria-controls={panelId}
      aria-label={label}
      tabIndex={selected ? 0 : -1}
      onClick={onSelect}
      onKeyDown={onKeyDown}
      className={className}
    >
      {face}
    </button>
  ) : (
    <button
      ref={buttonRef}
      type="button"
      aria-expanded={false}
      aria-label={`Open the briefing for ${label}`}
      onClick={onSelect}
      className={className}
    >
      {face}
    </button>
  );
}

type AirportTabFaceProps = Pick<Props, "airport" | "flightRole">;

function AirportTabFace({ airport, flightRole }: AirportTabFaceProps) {
  return (
    <>
      <AirportOutlineAvatar airportId={airport.id} fallback={<AirportShapeFrame shape={null} />} />
      <span aria-hidden className="flex flex-col gap-0.5">
        <span className="flex items-center gap-1.5">
          <span className="font-mono text-sm font-bold text-gray-900 dark:text-white">{airport.iataCode}</span>
          <span className="text-xs text-gray-300 dark:text-gray-600">•</span>
          <span className="font-mono text-xs text-gray-500 dark:text-gray-400">{airport.icaoCode}</span>
          {flightRole !== null && (
            <span className="ms-auto flex ps-3">
              <span className="inline-flex items-center rounded-full bg-gray-100 px-1.5 text-[0.6875rem] leading-4 font-bold tracking-wide text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                {flightRole.short}
              </span>
            </span>
          )}
        </span>
        <span className="whitespace-nowrap text-sm text-gray-700 dark:text-gray-200">{airport.name}</span>
      </span>
    </>
  );
}
