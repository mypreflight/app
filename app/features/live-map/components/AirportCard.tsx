import { Button } from "flowbite-react";
import { useEffect, useRef } from "react";
import { LuX } from "react-icons/lu";
import { livePhaseOf } from "~/features/live-map/model/calculation/livePhase.calculation";
import {
  AIRPORT_CARD_LISTS_AT_MOST,
  type AirportTraffic,
  type LiveFlight,
} from "~/features/live-map/model/liveMap.model";
import { toHuman } from "~/i18n/translate";
import { useNow } from "~/shared/hooks/useNow";
import { dateToTimezoneTime } from "~/shared/ui/Date/FormattedTimezoneTime";
import { CountryFlag } from "~/shared/ui/Display/CountryFlag";
import { FigureLabel } from "~/shared/ui/Display/FigureLabel";

type Props = {
  traffic: AirportTraffic;
  focusOnOpen: boolean;
  onClose: () => void;
  onSelectFlight: (flightId: string) => void;
  onListFlights: (icaoCode: string) => void;
};

type TrafficLine = {
  flight: LiveFlight;
  direction: string;
};

const CLOCK_TICK_MS = 30_000;

function zoneAbbreviation(date: Date, timezone: string): string {
  const part = new Intl.DateTimeFormat("en-GB", { timeZone: timezone, timeZoneName: "short" })
    .formatToParts(date)
    .find((piece) => piece.type === "timeZoneName");

  return part?.value ?? "";
}

function trafficLines({ airport, departing, arriving }: AirportTraffic): TrafficLine[] {
  return [
    ...departing.map((flight) => ({ flight, direction: `to ${flight.destination.iataCode}` })),
    ...arriving
      .filter((flight) => flight.departure.icaoCode !== airport.icaoCode)
      .map((flight) => ({ flight, direction: `from ${flight.departure.iataCode}` })),
  ];
}

export function AirportCard({ traffic, focusOnOpen, onClose, onSelectFlight, onListFlights }: Props) {
  const now = useNow(CLOCK_TICK_MS);
  const sectionRef = useRef<HTMLElement>(null);
  const { airport, departing, arriving, total } = traffic;
  const lines = trafficLines(traffic);

  useEffect(() => {
    if (focusOnOpen) sectionRef.current?.focus({ preventScroll: true });
  }, [focusOnOpen]);

  return (
    <section
      ref={sectionRef}
      tabIndex={-1}
      aria-label={`${airport.name} airport`}
      className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:border-gray-700 dark:bg-gray-900"
    >
      <div className="flex items-start gap-2">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="font-mono text-xs text-gray-500 dark:text-gray-400">
            {airport.icaoCode} · {airport.iataCode}
          </span>
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">{airport.name}</h2>
          <span className="flex items-center gap-1.5 text-sm text-gray-600 dark:text-gray-300">
            <CountryFlag code={airport.country.code} name={airport.country.name} />
            {airport.city.name}, {airport.country.name}
          </span>
        </div>
        <button
          type="button"
          aria-label="Close airport"
          onClick={onClose}
          className="flex size-8 shrink-0 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:text-gray-400 dark:hover:bg-gray-800"
        >
          <LuX aria-hidden className="size-4" />
        </button>
      </div>
      <div className="flex flex-col gap-0.5">
        <FigureLabel>Local time</FigureLabel>
        <span className="font-mono text-base tabular-nums text-gray-900 dark:text-white">
          {dateToTimezoneTime(now, airport.timezone)}{" "}
          <span className="text-xs text-gray-500 dark:text-gray-400">{zoneAbbreviation(now, airport.timezone)}</span>
        </span>
      </div>
      <div className="flex flex-col gap-2.5 border-t border-gray-200 pt-3 dark:border-gray-700">
        <dl className="grid grid-cols-2 gap-2">
          <div className="flex flex-col gap-0.5">
            <dt>
              <FigureLabel>Live from here</FigureLabel>
            </dt>
            <dd className="font-mono text-base tabular-nums text-gray-900 dark:text-white">
              {departing.length.toLocaleString("en-GB")}
            </dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt>
              <FigureLabel>Live to here</FigureLabel>
            </dt>
            <dd className="font-mono text-base tabular-nums text-gray-900 dark:text-white">
              {arriving.length.toLocaleString("en-GB")}
            </dd>
          </div>
        </dl>
        {total === 0 && (
          <p className="text-sm text-gray-500 dark:text-gray-400">Nobody is flying from or to here right now.</p>
        )}
        {total > 0 && total <= AIRPORT_CARD_LISTS_AT_MOST && (
          <ul className="flex flex-col gap-1">
            {lines.map(({ flight, direction }) => (
              <li key={flight.id}>
                <button
                  type="button"
                  onClick={() => onSelectFlight(flight.id)}
                  className="rounded text-left text-sm text-gray-700 hover:underline focus-visible:outline-2 focus-visible:outline-indigo-500 dark:text-gray-300"
                >
                  <span className="font-mono font-medium text-gray-900 dark:text-white">{flight.flightNumber}</span>{" "}
                  {direction} · {toHuman.liveMap.phase(livePhaseOf(flight.status)).toLowerCase()}
                </button>
              </li>
            ))}
          </ul>
        )}
        {total > AIRPORT_CARD_LISTS_AT_MOST && (
          <Button color="alternative" size="sm" onClick={() => onListFlights(airport.icaoCode)}>
            List its {total.toLocaleString("en-GB")} flights
          </Button>
        )}
      </div>
    </section>
  );
}
