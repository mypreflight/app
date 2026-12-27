import { findOnRoute } from "~/features/flight/model/calculation/routeSearch.calculation";
import type { MapAirport, RoutePlaces } from "~/features/flight/model/routeSearch.model";
import { fixName } from "~/features/route/model/mapper/fixName.mapper";
import { OceanicDirection, type OceanicTrack, type PlannedRouteFix } from "~/features/route/model/route.model";
import { MapSearch, type MapSearchResult } from "~/shared/ui/Map/MapSearch";

type Props = {
  etopsAirports: MapAirport[];
  airports: MapAirport[];
  fixes: PlannedRouteFix[];
  tracks: OceanicTrack[];
  openAirport: MapAirport | null;
  onOpenAirport: (airportId: string | null) => void;
  onShowFix: (fix: PlannedRouteFix) => void;
  onShowTrack: (track: OceanicTrack) => void;
};

function airportResult({ id, icaoCode, name }: MapAirport): MapSearchResult {
  return { key: id, name: icaoCode, note: name };
}

function fixKey({ ordinal }: PlannedRouteFix): string {
  return `fix-${ordinal}`;
}

function trackKey({ identifier, direction }: OceanicTrack): string {
  return `track-${identifier}-${direction}`;
}

/** Finds an airport, a waypoint of the route or an oceanic track, with the ETOPS airports one press away. */
export function RouteSearch({
  etopsAirports,
  airports,
  fixes,
  tracks,
  openAirport,
  onOpenAirport,
  onShowFix,
  onShowTrack,
}: Props) {
  const isEtops = openAirport === null || etopsAirports.some(({ id }) => id === openAirport.id);
  const switchable = isEtops ? etopsAirports : [...etopsAirports, openAirport];

  const find = (query: string) => {
    if (query.trim() === "") {
      return [{ title: "ETOPS airports", results: etopsAirports.map(airportResult) }];
    }
    const found: RoutePlaces = findOnRoute(airports, fixes, tracks, query);

    return [
      { title: "Airports", results: found.airports.map(airportResult) },
      {
        title: "Waypoints",
        results: found.fixes.map((fix) => ({ key: fixKey(fix), name: fixName(fix.ident), note: null })),
      },
      {
        title: "Oceanic tracks",
        results: found.tracks.map((track) => ({
          key: trackKey(track),
          name: track.identifier,
          note: track.direction === OceanicDirection.West ? "Westbound" : "Eastbound",
        })),
      },
    ];
  };
  const show = (key: string) => {
    const fix = fixes.find((each) => fixKey(each) === key);
    const track = tracks.find((each) => trackKey(each) === key);

    if (fix !== undefined) {
      onShowFix(fix);
    } else if (track !== undefined) {
      onShowTrack(track);
    } else {
      onOpenAirport(key);
    }
  };

  return (
    <MapSearch
      label="Find an airport, waypoint or track"
      placeholder="Airport, waypoint or track"
      find={find}
      onShow={show}
      onClear={() => onOpenAirport(null)}
    >
      {switchable.length > 0 && (
        <section
          aria-label="ETOPS airports"
          className="flex flex-wrap items-center gap-1 border-t border-gray-200 pt-2 dark:border-gray-700"
        >
          <h2 className="me-auto px-3 text-[0.8125rem] font-semibold text-gray-600 dark:text-gray-400">
            {etopsAirports.length > 0 ? "ETOPS airports" : "Airports"}
          </h2>
          {switchable.map(({ id, icaoCode }) => (
            <button
              key={id}
              type="button"
              aria-pressed={id === openAirport?.id}
              onClick={() => onOpenAirport(id === openAirport?.id ? null : id)}
              className="h-9 cursor-pointer rounded-full px-3 font-mono text-[0.9375rem] font-medium text-gray-900 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-indigo-500 aria-pressed:bg-indigo-600 aria-pressed:text-white pointer-coarse:h-11 dark:text-white dark:hover:bg-gray-800 dark:aria-pressed:bg-indigo-500"
            >
              {icaoCode}
            </button>
          ))}
        </section>
      )}
    </MapSearch>
  );
}
