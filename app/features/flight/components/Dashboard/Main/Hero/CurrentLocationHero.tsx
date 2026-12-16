import type { LatLngTuple } from "leaflet";
import React, { Suspense, useMemo, useState } from "react";
import { LuChevronRight, LuGlobe, LuMapPin, LuRotateCcw } from "react-icons/lu";
import { Link } from "react-router";
import { twMerge } from "tailwind-merge";
import type { Airport } from "~/features/airport";
import type { AirportLayout } from "~/features/airport/hooks/useAirportLayout";
import { GroundClock, GroundSince } from "~/features/flight/components/Dashboard/Main/Hero/GroundClock";
import type {
  GlobeEndpoint,
  LocationGlobeView,
} from "~/features/flight/components/Dashboard/Main/Hero/LocationGlobeDriver";
import { ParkedAircraftPin } from "~/features/flight/components/Dashboard/Main/Hero/ParkedAircraftPin";
import { useTravelOrigin } from "~/features/flight/components/Dashboard/Main/Hero/useTravelOrigin";
import type { GroundStop } from "~/features/flight/hooks/useGroundStop";
import { standName } from "~/features/parking-position/model/mapper/standName.mapper";
import { InitiateTravelModal } from "~/features/travel/components/InitiateTravelModal";
import { TravelType, type UserTravel } from "~/features/travel/model/travel.model";
import { useElementSize } from "~/shared/hooks/useElementSize";
import { useNow } from "~/shared/hooks/useNow";
import { skyPhaseAt } from "~/shared/lib/skyPhase";
import { dateToTimezoneTime } from "~/shared/ui/Date/FormattedTimezoneTime";
import { MapAttribution } from "~/shared/ui/Map/MapAttribution";

const LocationGlobe = React.lazy(() =>
  import("~/features/flight/components/Dashboard/Main/Hero/LocationGlobe").then((module) => ({
    default: module.LocationGlobe,
  })),
);

const WIDE_HERO_MIN_WIDTH = 880;
const ONE_ROW_FIGURES_MIN_WIDTH = 480;
const STAND_ZOOM = 14.6;
const AIRPORT_ZOOM = 13;
const LOCAL_TIME_REFRESH_MS = 15_000;

const ARRIVAL_VERB: Record<TravelType, string> = {
  [TravelType.PerformingFlight]: "Arrived from",
  [TravelType.DeadHeadManual]: "Moved from",
  [TravelType.DeadHeadAutomatic]: "Repositioned from",
};

const FIGURE = "font-mono font-bold tabular-nums text-gray-900 dark:text-white";
const ON_SKY_MUTED = "text-indigo-900/80 dark:text-indigo-200";
const MAP_CONTROL =
  "inline-flex size-9 items-center justify-center rounded-lg border border-indigo-300 bg-white/70 text-indigo-900 transition-colors hover:bg-white hover:text-gray-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 aria-pressed:border-indigo-500 aria-pressed:bg-white aria-pressed:text-indigo-700 pointer-coarse:size-11 dark:border-indigo-200/25 dark:bg-gray-950/50 dark:text-indigo-200 dark:hover:bg-gray-950/70 dark:hover:text-white dark:focus-visible:outline-indigo-400 dark:aria-pressed:border-indigo-200/45 dark:aria-pressed:bg-indigo-200/15 dark:aria-pressed:text-white";

type Props = {
  groundStop: GroundStop;
  layout: AirportLayout;
  latestTravel: UserTravel | null;
  travelFlightNumber?: string;
  onTravelCreated: () => void;
};

function utcOffset(date: Date, timezone: string): string {
  const offset = new Intl.DateTimeFormat("en-US", { timeZone: timezone, timeZoneName: "shortOffset" })
    .formatToParts(date)
    .find((part) => part.type === "timeZoneName")?.value;

  return (offset ?? "GMT").replace("GMT", "UTC").replace("-", "−");
}

function position(airport: Pick<Airport, "location">): LatLngTuple {
  return [airport.location.latitude, airport.location.longitude];
}

type LocalTimeProps = {
  timezone: string;
};

function LocalTime({ timezone }: LocalTimeProps) {
  const now = useNow(LOCAL_TIME_REFRESH_MS);

  return (
    <span className={twMerge("text-xs", ON_SKY_MUTED)}>
      Local time <span className={twMerge(FIGURE, "text-sm")}>{dateToTimezoneTime(now, timezone)}</span>{" "}
      {utcOffset(now, timezone)}
    </span>
  );
}

type HeroFigureProps = {
  label: React.ReactNode;
  children: React.ReactNode;
};

function HeroFigure({ label, children }: HeroFigureProps) {
  return (
    <div className="flex flex-col-reverse gap-1 border-s border-indigo-900/15 px-5 first:border-s-0 first:ps-0 dark:border-indigo-200/20">
      <dt className={twMerge("whitespace-nowrap text-xs", ON_SKY_MUTED)}>{label}</dt>
      <dd className={twMerge(FIGURE, "whitespace-nowrap text-2xl leading-8")}>{children}</dd>
    </div>
  );
}

type ArrivalLineProps = {
  travel: UserTravel;
  flightNumber?: string;
};

function ArrivalLine({ travel, flightNumber }: ArrivalLineProps) {
  const code = twMerge(FIGURE, "text-sm");

  return (
    <span className="me-auto min-w-0 text-sm text-indigo-950 dark:text-indigo-200">
      {ARRIVAL_VERB[travel.type]} <span className={code}>{travel.departureAirport.iataCode}</span>
      {flightNumber && (
        <>
          {" "}
          on <span className={code}>{flightNumber}</span>
        </>
      )}
      {" · "}
      <span className={code}>{travel.distance.toLocaleString("en-US")}</span> nm
    </span>
  );
}

export function CurrentLocationHero({ groundStop, layout, latestTravel, travelFlightNumber, onTravelCreated }: Props) {
  const { airport, since, arrivedOn } = groundStop;
  const { ref: heroRef, width } = useElementSize<HTMLElement>();
  const [view, setView] = useState<LocationGlobeView>("globe");
  const [replay, setReplay] = useState(0);
  const [showTravelModal, setShowTravelModal] = useState(false);
  const stacked = width > 0 && width < WIDE_HERO_MIN_WIDTH;
  const figuresInPairs = width > 0 && width < ONE_ROW_FIGURES_MIN_WIDTH;
  const stand = layout.stand;
  const standPosition = stand?.coordinates ?? null;
  const { airport: origin, settled: originSettled } = useTravelOrigin(latestTravel, arrivedOn, airport);
  const [globeUnavailable, setGlobeUnavailable] = useState(false);

  const destination = useMemo(
    (): GlobeEndpoint => ({ position: position(airport), code: airport.iataCode }),
    [airport],
  );
  const originEndpoint = useMemo(
    (): GlobeEndpoint | null => (origin === null ? null : { position: position(origin), code: origin.iataCode }),
    [origin],
  );
  const ground = useMemo(
    (): LatLngTuple => (standPosition ? [standPosition.latitude, standPosition.longitude] : position(airport)),
    [standPosition, airport],
  );
  const aircraft = arrivedOn ? { registration: arrivedOn.aircraft.registration, operator: arrivedOn.operator } : null;
  const groundName = stand ? `stand ${standName(stand.name)}` : airport.iataCode;

  return (
    <section
      data-globe-frame={true}
      ref={heroRef}
      aria-labelledby="current-location-title"
      data-sky={skyPhaseAt(airport.timezone)}
      className="sky-band relative isolate mt-[calc(min(20cqw,120px)+8px)] flex flex-wrap rounded-2xl border border-indigo-300/60 dark:border-indigo-300/20"
    >
      <div
        className={twMerge(
          "relative z-[2] flex min-w-0 grow flex-col px-8 pb-[22px] pt-7 max-sm:px-4 max-sm:pt-5",
          stacked ? "basis-full" : "basis-0",
        )}
      >
        <div className="flex items-baseline justify-between gap-3">
          <h2
            id="current-location-title"
            className="text-xs font-bold uppercase tracking-wider text-indigo-950 dark:text-indigo-200"
          >
            Current location
          </h2>
          <LocalTime timezone={airport.timezone} />
        </div>

        <div className="mt-4 flex flex-col">
          <span className={twMerge(FIGURE, "text-7xl leading-[64px] tracking-tight max-sm:text-6xl")}>
            {airport.iataCode}
          </span>
          <span className="mt-3 text-2xl font-bold leading-8 text-gray-900 dark:text-white">{airport.name}</span>
          <span className="mt-0.5 text-sm text-indigo-950 dark:text-indigo-200">
            {airport.city.name}, {airport.country.name} · <span className="font-mono">{airport.icaoCode}</span>
          </span>
        </div>

        <dl
          className={twMerge(
            "mb-14 mt-7 flex flex-wrap gap-y-3.5",
            figuresInPairs && "grid grid-cols-2 [&>:nth-child(3)]:border-s-0 [&>:nth-child(3)]:ps-0",
          )}
        >
          {since && (
            <HeroFigure label={<GroundSince since={since} />}>
              <GroundClock since={since} />
            </HeroFigure>
          )}
          {stand && (
            <HeroFigure label={layout.standTerminal ? `Stand · ${layout.standTerminal.shortName}` : "Stand"}>
              {standName(stand.name)}
            </HeroFigure>
          )}
          {arrivedOn && (
            <HeroFigure label={arrivedOn.aircraft.airframe.name}>{arrivedOn.aircraft.registration}</HeroFigure>
          )}
        </dl>

        <div className="relative mt-auto flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-indigo-900/15 pt-3.5 dark:border-indigo-200/20">
          <div aria-hidden={true} className="sky-band-clouds -inset-x-8 bottom-[calc(100%+1px)] max-sm:-inset-x-4" />
          {latestTravel && <ArrivalLine travel={latestTravel} flightNumber={travelFlightNumber} />}
          <div className="ms-auto flex items-center gap-4">
            <button
              type="button"
              onClick={() => setShowTravelModal(true)}
              className="relative z-[1] inline-flex h-8 items-center rounded-lg border border-indigo-900/25 bg-white/60 px-3 text-xs font-semibold text-gray-900 transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 active:scale-[0.96] pointer-coarse:h-11 dark:border-indigo-200/30 dark:bg-gray-950/30 dark:text-white dark:hover:bg-gray-950/45"
            >
              New travel
            </button>
            <Link
              to={`/airports-library/${airport.id}`}
              viewTransition
              className="inline-flex shrink-0 items-center gap-1 text-xs font-bold uppercase tracking-wider text-indigo-800 after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-indigo-500 dark:text-indigo-100"
            >
              Airport details
              <LuChevronRight className="size-3.5" aria-hidden={true} />
            </Link>
          </div>
        </div>
      </div>

      <div
        className={twMerge(
          "relative aspect-[3/2] w-[min(600px,52%)] shrink-0 self-stretch",
          stacked && "order-first mx-auto w-full max-w-[600px] basis-full",
        )}
      >
        {width > 0 && originSettled && !globeUnavailable && (
          <Suspense fallback={null}>
            <LocationGlobe
              destination={destination}
              origin={originEndpoint}
              ground={ground}
              groundZoom={standPosition ? STAND_ZOOM : AIRPORT_ZOOM}
              view={view}
              replay={replay}
              stacked={stacked}
              onUnavailable={() => setGlobeUnavailable(true)}
              pin={
                aircraft || stand ? (
                  <ParkedAircraftPin aircraft={aircraft} standName={stand ? standName(stand.name) : null} />
                ) : null
              }
            />
          </Suspense>
        )}

        {!globeUnavailable && (
          <fieldset className="absolute bottom-4 left-4 z-[3] m-0 flex gap-1.5 border-0 p-0">
            <legend className="sr-only">Map view</legend>
            <button
              type="button"
              className={MAP_CONTROL}
              aria-label="Show the globe"
              title="Globe"
              aria-pressed={view === "globe"}
              onClick={() => setView("globe")}
            >
              <LuGlobe className="size-4" aria-hidden={true} />
            </button>
            <button
              type="button"
              className={MAP_CONTROL}
              aria-label={`Show ${groundName}`}
              title={stand ? `Stand ${standName(stand.name)}` : airport.iataCode}
              aria-pressed={view === "ground"}
              onClick={() => setView("ground")}
            >
              <LuMapPin className="size-4" aria-hidden={true} />
            </button>
            <button
              type="button"
              className={MAP_CONTROL}
              aria-label={originEndpoint ? "Replay the arrival" : "Replay"}
              title="Replay"
              onClick={() => {
                setView("globe");
                setReplay((count) => count + 1);
              }}
            >
              <LuRotateCcw className="size-4" aria-hidden={true} />
            </button>
          </fieldset>
        )}

        {!globeUnavailable && (
          <MapAttribution className="bottom-2.5 right-3 z-[3] max-w-[calc(100%-10rem)] bg-transparent px-0 text-right text-xs text-indigo-900/70 dark:bg-transparent dark:text-indigo-200/70" />
        )}
      </div>

      {showTravelModal && (
        <InitiateTravelModal
          close={() => setShowTravelModal(false)}
          onTravelCreated={onTravelCreated}
          currentAirportId={airport.id}
        />
      )}
    </section>
  );
}
