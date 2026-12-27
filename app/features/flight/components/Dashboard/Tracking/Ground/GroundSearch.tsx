import { useMemo, useState } from "react";
import { LuCheck } from "react-icons/lu";
import type { AirportGround } from "~/features/airport-map/hooks/useAirportGround";
import { findGround, groundOf } from "~/features/flight/model/calculation/groundSearch.calculation";
import { type FoundGround, GroundKind } from "~/features/flight/model/groundSearch.model";
import { MapSearch, type MapSearchResult } from "~/shared/ui/Map/MapSearch";

const TITLES: Record<GroundKind, string> = {
  [GroundKind.Stand]: "Stands",
  [GroundKind.Gate]: "Gates",
  [GroundKind.Taxiway]: "Taxiways",
};

type Props = {
  ground: AirportGround;
  /** The flight's stand here, marked as the one selected. */
  assignedStandId: string | null;
  /** Makes a stand the flight's own; null where it can only be shown. */
  onSelectStand: ((standId: string) => void) | null;
  onFound: (found: FoundGround | null) => void;
};

/** Finds a stand, gate or taxiway on the airport's map. */
export function GroundSearch({ ground, assignedStandId, onSelectStand, onFound }: Props) {
  const [picked, setPicked] = useState<FoundGround | null>(null);
  const places = useMemo(() => groundOf(ground.records, ground.map?.taxiways ?? []), [ground]);

  const toResult = ({ key, kind, name, note }: FoundGround): MapSearchResult => ({
    key,
    name,
    note,
    choice:
      onSelectStand === null || kind !== GroundKind.Stand ? undefined : key === assignedStandId ? "chosen" : "open",
  });
  const find = (query: string) => {
    const found = findGround(places, query);

    return Object.values(GroundKind).map((kind) => ({
      title: TITLES[kind],
      results: found.filter((each) => each.kind === kind).map(toResult),
    }));
  };
  const show = (key: string) => {
    const found = places.find((place) => place.key === key) ?? null;
    setPicked(found);
    onFound(found);
  };
  const isAssigned = picked !== null && picked.key === assignedStandId;

  return (
    <MapSearch
      label="Find a stand, gate or taxiway"
      placeholder="Stand, gate or taxiway"
      find={find}
      onShow={show}
      onSelect={(key) => {
        onSelectStand?.(key);
        show(key);
      }}
      onClear={() => {
        setPicked(null);
        onFound(null);
      }}
    >
      {onSelectStand !== null && picked?.kind === GroundKind.Stand && (
        <button
          type="button"
          disabled={isAssigned}
          onClick={() => onSelectStand(picked.key)}
          className="flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-2xl bg-indigo-600 px-3 text-sm font-semibold text-white hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 disabled:cursor-default disabled:bg-indigo-50 disabled:text-indigo-700 dark:bg-indigo-500 dark:disabled:bg-indigo-500/15 dark:disabled:text-indigo-200"
        >
          {isAssigned && <LuCheck aria-hidden={true} className="size-4" />}
          {isAssigned ? `${picked.name} is your arrival stand` : `Select ${picked.name}`}
        </button>
      )}
    </MapSearch>
  );
}
