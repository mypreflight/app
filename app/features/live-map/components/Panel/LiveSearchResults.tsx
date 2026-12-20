import { Button } from "flowbite-react";
import { Link } from "react-router";
import { LiveFlightList } from "~/features/live-map/components/Panel/LiveFlightList";
import { LivePanelHeading } from "~/features/live-map/components/Panel/LivePanelHeading";
import { groupByPhase } from "~/features/live-map/model/calculation/livePhase.calculation";
import type { LiveSearchResults as Results } from "~/features/live-map/model/liveMap.model";
import { CountryFlag } from "~/shared/ui/Display/CountryFlag";

type Props = {
  query: string;
  results: Results;
  selectedId: string | null;
  onSelectFlight: (flightId: string) => void;
  onSelectAirport: (icaoCode: string) => void;
};

export function LiveSearchResults({ query, results, selectedId, onSelectFlight, onSelectAirport }: Props) {
  const { flights, airports, flightId } = results;

  if (flightId !== null && flights.length === 0) {
    return (
      <div className="flex flex-col gap-3 px-2 pt-4">
        <p className="text-sm text-gray-700 dark:text-gray-300">
          That flight isn’t on the live map. A flight shared by link opens from its ID.
        </p>
        <Button as={Link} to={`/map/${flightId}`} color="indigo" className="w-full">
          Open flight
        </Button>
      </div>
    );
  }

  if (flights.length === 0 && airports.length === 0) {
    return (
      <p className="px-2 pt-4 text-sm text-gray-600 dark:text-gray-300">
        No live flight or airport matches “{query.trim()}”.
      </p>
    );
  }

  return (
    <div>
      {airports.length > 0 && (
        <>
          <LivePanelHeading count={airports.length}>Airports</LivePanelHeading>
          <ul>
            {airports.map((airport) => (
              <li key={airport.icaoCode}>
                <button
                  type="button"
                  onClick={() => onSelectAirport(airport.icaoCode)}
                  className="flex w-full items-center gap-2.5 rounded-lg p-2 text-left transition-colors hover:bg-gray-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-500 dark:hover:bg-gray-800"
                >
                  <CountryFlag code={airport.country.code} name={airport.country.name} />
                  <span className="font-mono text-sm font-medium text-gray-900 dark:text-white">
                    {airport.icaoCode}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm text-gray-600 dark:text-gray-300">
                    {airport.name}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {flights.length > 0 && (
        <LiveFlightList
          groups={groupByPhase(flights)}
          selectedId={selectedId}
          onSelect={onSelectFlight}
          withHeadings={true}
          resetKey={`search:${query}`}
        />
      )}
    </div>
  );
}
