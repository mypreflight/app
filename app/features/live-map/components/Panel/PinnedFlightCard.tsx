import { Button } from "flowbite-react";
import { LuX } from "react-icons/lu";
import { Link } from "react-router";
import { twMerge } from "tailwind-merge";
import { hasAircraftImage } from "~/features/aircraft/components/Aircraft/AircraftImage";
import { AircraftProfile } from "~/features/aircraft/components/Aircraft/AircraftProfile";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import { LiveOperatorMark } from "~/features/live-map/components/Panel/LiveOperatorMark";
import { isOnGround, livePhaseOf } from "~/features/live-map/model/calculation/livePhase.calculation";
import {
  type LiveFlight,
  type LiveFlightDetail,
  LiveFlightDetailState,
  LivePhase,
} from "~/features/live-map/model/liveMap.model";
import {
  formatLiveAltitude,
  formatLiveGroundSpeed,
  formatLiveTrack,
  gateStatusLabel,
  groundAirportOf,
  positionAgeLabel,
  routeCodes,
} from "~/features/live-map/model/mapper/liveFigures.mapper";
import { toHuman } from "~/i18n/translate";
import { useNow } from "~/shared/hooks/useNow";
import { FigureLabel } from "~/shared/ui/Display/FigureLabel";

type Props = {
  flight: LiveFlight;
  detail: LiveFlightDetail | null;
  receivedAt: number;
  departure: AirportMarker | undefined;
  destination: AirportMarker | undefined;
  isLive: boolean;
  onClose: () => void;
};

type Figure = {
  label: string;
  value: string;
  isData: boolean;
};

const AGE_TICK_MS = 1000;

function figuresOf(flight: LiveFlight): Figure[] {
  const { position } = flight;
  const phase = livePhaseOf(flight.status);

  if (phase === LivePhase.InTheAir) {
    return [
      { label: "Altitude", value: formatLiveAltitude(position.altitude), isData: true },
      { label: "Ground speed", value: formatLiveGroundSpeed(position.groundSpeed), isData: true },
      { label: "Track", value: formatLiveTrack(position.track), isData: true },
    ];
  }

  const status = phase === LivePhase.AtTheGate ? gateStatusLabel(flight) : toHuman.liveMap.phase(phase);

  return [
    { label: "Status", value: status, isData: false },
    { label: "At", value: groundAirportOf(flight), isData: true },
    { label: "Ground speed", value: formatLiveGroundSpeed(position.groundSpeed), isData: true },
  ];
}

function placeName(airport: AirportMarker | undefined, fallback: string): string {
  return airport?.city.name ?? fallback;
}

function noteOf(flight: LiveFlight, state: LiveFlightDetailState, isLive: boolean, age: number): string {
  if (state === LiveFlightDetailState.Gone) {
    return "This flight is no longer shared.";
  }

  if (!isLive) {
    return "This flight has left the live map. Track it to see how it ended.";
  }

  const where = isOnGround(flight)
    ? `On the ground at ${groundAirportOf(flight)}. ${positionAgeLabel(age)}.`
    : `${positionAgeLabel(age)}.`;

  return state === LiveFlightDetailState.Failed
    ? `${where} The aircraft and track aren’t available right now. Trying again every 10 seconds.`
    : where;
}

export function PinnedFlightCard({ flight, detail, receivedAt, departure, destination, isLive, onClose }: Props) {
  const now = useNow(AGE_TICK_MS);
  const age = flight.position.ageSeconds + Math.max(0, (now.getTime() - receivedAt) / 1000);
  const state = detail?.state ?? LiveFlightDetailState.Loading;
  const loaded = detail?.flight ?? null;
  const type = loaded?.aircraft.airframe.type ?? null;
  const illustrated = type !== null && hasAircraftImage(type);
  const operator = { ...flight.operator, logoUrl: loaded?.operator.logoUrl ?? null };

  return (
    <section
      aria-label={`Selected flight ${flight.flightNumber}`}
      className="mx-0 mt-2 mb-1 flex flex-col gap-2.5 rounded-lg bg-indigo-50 p-3 dark:bg-indigo-400/10"
    >
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center">
          <LiveOperatorMark
            operator={operator}
            alt={`${flight.operator.shortName} tail fin`}
            className="max-h-[38px]"
            codeClassName="text-base"
          />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-base font-bold text-indigo-700 dark:text-indigo-300">
            {flight.flightNumber}{" "}
            <span className="text-xs font-normal text-gray-600 dark:text-gray-300">{flight.operator.shortName}</span>
          </span>
          <span className="font-mono text-xs text-gray-700 dark:text-gray-300">{routeCodes(flight)}</span>
        </span>
        <button
          type="button"
          aria-label="Close flight"
          onClick={onClose}
          className="flex size-8 shrink-0 items-center justify-center rounded-lg text-gray-600 hover:bg-indigo-100 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:text-gray-300 dark:hover:bg-indigo-400/15"
        >
          <LuX aria-hidden className="size-4" />
        </button>
      </div>
      <p className="text-base font-bold text-gray-900 dark:text-white">
        {placeName(departure, flight.departure.iataCode)} to {placeName(destination, flight.destination.iataCode)}
      </p>
      {state === LiveFlightDetailState.Loading && (
        <div
          aria-hidden
          data-testid="aircraft-loading"
          className="aspect-[1200/418] w-full rounded-md bg-indigo-100/70 motion-safe:animate-pulse dark:bg-indigo-400/10"
        />
      )}
      {illustrated && <AircraftProfile type={type} name={`${type} illustration`} />}
      <p
        className={twMerge(
          "font-mono text-xs text-gray-600 dark:text-gray-300",
          illustrated || state === LiveFlightDetailState.Loading ? "text-center" : "text-left",
        )}
      >
        {type === null ? flight.registration : `${type} · ${flight.registration}`}
      </p>
      <dl className="grid grid-cols-3 gap-2">
        {figuresOf(flight).map((figure) => (
          <div key={figure.label} className="flex min-w-0 flex-col gap-0.5">
            <dt>
              <FigureLabel>{figure.label}</FigureLabel>
            </dt>
            <dd
              className={twMerge(
                "truncate text-base text-gray-900 dark:text-white",
                figure.isData && "font-mono tabular-nums",
              )}
            >
              {figure.value}
            </dd>
          </div>
        ))}
      </dl>
      <p className="text-xs text-gray-600 dark:text-gray-300">{noteOf(flight, state, isLive, age)}</p>
      {state !== LiveFlightDetailState.Gone && (
        <Button as={Link} to={`/map/${flight.id}`} color="indigo" className="w-full">
          Track flight
        </Button>
      )}
    </section>
  );
}
