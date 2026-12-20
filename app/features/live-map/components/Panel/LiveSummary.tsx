import { LuChevronRight } from "react-icons/lu";
import { LiveFlightList } from "~/features/live-map/components/Panel/LiveFlightList";
import { LiveOperatorMark } from "~/features/live-map/components/Panel/LiveOperatorMark";
import { LivePanelHeading } from "~/features/live-map/components/Panel/LivePanelHeading";
import {
  type AirlineTraffic,
  type AirportTraffic,
  LIST_MOST_IN_VIEW,
  type LiveFlight,
  type LivePhase,
  type PhaseCount,
} from "~/features/live-map/model/liveMap.model";
import { toHuman } from "~/i18n/translate";
import { CountryFlag } from "~/shared/ui/Display/CountryFlag";

type Props = {
  phases: PhaseCount[];
  openPhase: LivePhase | null;
  openPhaseFlights: LiveFlight[];
  busiest: AirportTraffic[];
  airlines: AirlineTraffic[];
  selectedId: string | null;
  onTogglePhase: (phase: LivePhase) => void;
  onSelectFlight: (flightId: string) => void;
  onSelectAirport: (icaoCode: string) => void;
};

function flightCount(count: number): string {
  return `${count.toLocaleString("en-GB")} ${count === 1 ? "flight" : "flights"}`;
}

export function LiveSummary({
  phases,
  openPhase,
  openPhaseFlights,
  busiest,
  airlines,
  selectedId,
  onTogglePhase,
  onSelectFlight,
  onSelectAirport,
}: Props) {
  return (
    <div>
      <LivePanelHeading>In view</LivePanelHeading>
      <ul>
        {phases.map(({ phase, count }) => {
          const open = phase === openPhase;

          return (
            <li key={phase}>
              <button
                type="button"
                aria-expanded={open}
                disabled={count === 0}
                onClick={() => onTogglePhase(phase)}
                className="flex h-10 w-full items-center gap-3 rounded-lg px-2 text-left text-sm text-gray-900 transition-colors hover:bg-gray-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-500 disabled:cursor-default disabled:text-gray-500 disabled:hover:bg-transparent aria-expanded:bg-gray-50 dark:text-white dark:hover:bg-gray-800 dark:disabled:text-gray-400 dark:aria-expanded:bg-gray-800"
              >
                <span className="flex-1">{toHuman.liveMap.phase(phase)}</span>
                <span className="font-mono tabular-nums">{count.toLocaleString("en-GB")}</span>
                <LuChevronRight
                  aria-hidden
                  className="size-4 text-gray-500 transition-transform duration-150 motion-reduce:transition-none dark:text-gray-400"
                  style={{ transform: open ? "rotate(90deg)" : undefined }}
                />
              </button>
              {open && (
                <LiveFlightList
                  groups={[{ phase, flights: openPhaseFlights }]}
                  selectedId={selectedId}
                  onSelect={onSelectFlight}
                  withHeadings={false}
                  resetKey={phase}
                />
              )}
            </li>
          );
        })}
      </ul>
      <p className="mx-2 mt-1.5 text-xs leading-relaxed text-gray-500 dark:text-gray-400">
        The list shows each flight once {LIST_MOST_IN_VIEW} or fewer are in view. Zoom in, search, or open a phase.
      </p>

      {busiest.length > 0 && (
        <>
          <LivePanelHeading className="pt-4.5">Busiest airports in view</LivePanelHeading>
          <ul>
            {busiest.map(({ airport, total }) => (
              <li key={airport.icaoCode}>
                <button
                  type="button"
                  onClick={() => onSelectAirport(airport.icaoCode)}
                  aria-label={`${airport.icaoCode}, ${airport.city.name}: ${flightCount(total)}`}
                  className="flex h-10 w-full items-center gap-2.5 rounded-lg px-2 text-left text-sm transition-colors hover:bg-gray-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-500 dark:hover:bg-gray-800"
                >
                  <CountryFlag code={airport.country.code} name={airport.country.name} />
                  <span className="font-mono font-medium text-gray-900 dark:text-white">{airport.icaoCode}</span>
                  <span className="flex-1 truncate text-gray-600 dark:text-gray-300">{airport.city.name}</span>
                  <span className="font-mono tabular-nums text-gray-900 dark:text-white">
                    {total.toLocaleString("en-GB")}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {airlines.length > 0 && (
        <>
          <LivePanelHeading className="pt-4.5 pb-2">Airlines in view</LivePanelHeading>
          <ul className="grid grid-cols-4 gap-1 px-1">
            {airlines.map(({ operator, count }) => (
              <li
                key={operator.icaoCode}
                aria-label={`${operator.shortName}: ${flightCount(count)}`}
                title={`${operator.shortName}: ${flightCount(count)}`}
                className="flex flex-col items-center gap-1 rounded-lg pt-2 pb-1.5"
              >
                <span className="flex h-9 w-10 items-center justify-center">
                  <LiveOperatorMark operator={operator} alt="" className="max-h-9" />
                </span>
                <span className="font-mono text-xs tabular-nums text-gray-700 dark:text-gray-300">
                  {count.toLocaleString("en-GB")}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
