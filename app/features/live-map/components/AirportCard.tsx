import { Button, Spinner } from "flowbite-react";
import { Fragment, useEffect, useRef } from "react";
import { LuX } from "react-icons/lu";
import { layoutSummary } from "~/features/live-map/model/calculation/airportLayout.calculation";
import { livePhaseOf } from "~/features/live-map/model/calculation/livePhase.calculation";
import {
  AIRPORT_CARD_LISTS_AT_MOST,
  type AirportLayout,
  AirportLayoutState,
  type AirportTraffic,
  type LiveFlight,
} from "~/features/live-map/model/liveMap.model";
import { toHuman } from "~/i18n/translate";
import { useNow } from "~/shared/hooks/useNow";
import { dateToTimezoneTime } from "~/shared/ui/Date/FormattedTimezoneTime";
import { CountryFlag } from "~/shared/ui/Display/CountryFlag";

type Props = {
  traffic: AirportTraffic;
  focusOnOpen: boolean;
  layout: AirportLayout | null;
  onClose: () => void;
  onSelectFlight: (flightId: string) => void;
  onListFlights: (icaoCode: string) => void;
  onShowLayout: () => void;
  onHideLayout: () => void;
};

type LayoutControlProps = {
  layout: AirportLayout | null;
  onShow: () => void;
  onHide: () => void;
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

function LayoutControl({ layout, onShow, onHide }: LayoutControlProps) {
  if (layout?.state === AirportLayoutState.Loading) {
    return (
      <Button color="alternative" size="xs" disabled aria-busy className="w-full">
        <Spinner size="xs" className="mr-2" aria-hidden />
        Loading runways, gates and stands
      </Button>
    );
  }

  if (layout?.state === AirportLayoutState.Shown) {
    const summary = layoutSummary(layout);

    return (
      <div className="flex items-center gap-2">
        <p role="status" className="min-w-0 flex-1 text-xs text-gray-600 dark:text-gray-300">
          {summary.length === 0
            ? "We hold no runways, gates or stands here yet."
            : summary.map((part, index) => (
                <Fragment key={part}>
                  {index > 0 && " · "}
                  <span className="whitespace-nowrap">{part}</span>
                </Fragment>
              ))}
        </p>
        <Button color="alternative" size="xs" onClick={onHide}>
          Hide
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      {layout?.state === AirportLayoutState.Failed && (
        <p role="alert" className="text-xs text-red-700 dark:text-red-400">
          The runways, gates and stands couldn’t be loaded.
        </p>
      )}
      <Button color="alternative" size="xs" onClick={onShow} className="w-full">
        {layout?.state === AirportLayoutState.Failed ? "Try again" : "Show runways, gates and stands"}
      </Button>
    </div>
  );
}

export function AirportCard({
  traffic,
  focusOnOpen,
  layout,
  onClose,
  onSelectFlight,
  onListFlights,
  onShowLayout,
  onHideLayout,
}: Props) {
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
      className="flex flex-col gap-2.5 rounded-xl border border-gray-200 bg-white p-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:border-gray-700 dark:bg-gray-900"
    >
      <div className="flex items-start gap-2">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="font-mono text-xs text-gray-500 dark:text-gray-400">
            {airport.icaoCode} · {airport.iataCode}
          </span>
          <h2 className="text-sm font-semibold text-gray-900 dark:text-white">{airport.name}</h2>
          <p className="text-xs text-gray-600 dark:text-gray-300">
            <CountryFlag
              code={airport.country.code}
              name={airport.country.name}
              className="mr-1.5 inline-block align-[-0.2em]"
            />
            {airport.city.name}, {airport.country.name}{" "}
            <span className="whitespace-nowrap">
              <span aria-hidden>· </span>
              <span className="sr-only">Local time </span>
              <span className="font-mono tabular-nums text-gray-900 dark:text-white">
                {dateToTimezoneTime(now, airport.timezone)}
              </span>{" "}
              {zoneAbbreviation(now, airport.timezone)}
            </span>
          </p>
        </div>
        <button
          type="button"
          aria-label="Close airport"
          onClick={onClose}
          className="-mt-1 -mr-1 flex size-7 shrink-0 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:text-gray-400 dark:hover:bg-gray-800"
        >
          <LuX aria-hidden className="size-4" />
        </button>
      </div>
      <div className="flex flex-col gap-2 border-t border-gray-200 pt-2.5 dark:border-gray-700">
        {total === 0 ? (
          <p className="text-xs text-gray-500 dark:text-gray-400">No live flights from or to here right now.</p>
        ) : (
          <p className="text-xs text-gray-600 dark:text-gray-300">
            <span className="font-mono tabular-nums text-gray-900 dark:text-white">
              {departing.length.toLocaleString("en-GB")}
            </span>{" "}
            leaving ·{" "}
            <span className="font-mono tabular-nums text-gray-900 dark:text-white">
              {arriving.length.toLocaleString("en-GB")}
            </span>{" "}
            heading here
          </p>
        )}
        {total > 0 && total <= AIRPORT_CARD_LISTS_AT_MOST && (
          <ul className="flex flex-col gap-1 text-xs">
            {lines.map(({ flight, direction }) => (
              <li key={flight.id}>
                <button
                  type="button"
                  onClick={() => onSelectFlight(flight.id)}
                  className="rounded text-left text-xs text-gray-700 hover:underline focus-visible:outline-2 focus-visible:outline-indigo-500 dark:text-gray-300"
                >
                  <span className="font-mono font-medium text-gray-900 dark:text-white">{flight.flightNumber}</span>{" "}
                  {direction} · {toHuman.liveMap.phase(livePhaseOf(flight.status)).toLowerCase()}
                </button>
              </li>
            ))}
          </ul>
        )}
        {total > AIRPORT_CARD_LISTS_AT_MOST && (
          <Button color="alternative" size="xs" onClick={() => onListFlights(airport.icaoCode)} className="w-full">
            List its {total.toLocaleString("en-GB")} flights
          </Button>
        )}
      </div>
      <LayoutControl layout={layout} onShow={onShowLayout} onHide={onHideLayout} />
    </section>
  );
}
