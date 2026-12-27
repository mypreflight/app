import { Button } from "flowbite-react";
import type { LatLngTuple } from "leaflet";
import React, { Suspense, useMemo, useState } from "react";
import { FaArrowRight } from "react-icons/fa";
import { Link, useNavigate } from "react-router";
import { twMerge } from "tailwind-merge";
import { AdsbProvider } from "~/features/adsb/hooks/useAdsbData";
import { AircraftRegistrationLink } from "~/features/aircraft/components/Aircraft/AircraftRegistrationLink";
import { DelayBadge } from "~/features/flight/components/Dashboard/Main/Box/DelayBadge";
import {
  type GlobeGroundControl,
  GlobeViewControls,
} from "~/features/flight/components/Dashboard/Main/Hero/GlobeViewControls";
import { HeroFigure } from "~/features/flight/components/Dashboard/Main/Hero/HeroFigure";
import {
  COMPACT_FIGURE_ROW,
  ORB_GLOBE,
  ORB_HERO_MAX_WIDTH,
  PAIRED_FIGURES,
} from "~/features/flight/components/Dashboard/Main/Hero/heroLayout";
import type {
  GlobeEndpoint,
  GlobeOrigin,
  LocationGlobeView,
} from "~/features/flight/components/Dashboard/Main/Hero/LocationGlobeDriver";
import { ParkedAircraftPin } from "~/features/flight/components/Dashboard/Main/Hero/ParkedAircraftPin";
import {
  canMorphIntoTracking,
  openTrackingFromGlobe,
  warmTrackingGlobe,
} from "~/features/flight/components/Dashboard/Tracking/Map/globeEntry";
import { LifecycleTrack } from "~/features/flight/components/Dashboard/Tracking/Progress/LifecycleTrack";
import { useCountdown } from "~/features/flight/components/Dashboard/Tracking/Progress/useCountdown";
import { useFlightEvents } from "~/features/flight/hooks/useFlightEvents";
import { useLiveFlightPath } from "~/features/flight/hooks/useLiveFlightPath";
import { useMapProjection } from "~/features/flight/hooks/useMapProjection";
import type { BlockEvent, BlockTimeSummary, TimeProvenance } from "~/features/flight/model/blockEvents.model";
import {
  blockReference,
  blockTimeSummary,
  nextAction,
  resolveBlockEvents,
} from "~/features/flight/model/calculation/blockEvents.calculation";
import {
  airportPosition,
  currentFlightGlobe,
} from "~/features/flight/model/calculation/currentFlightGlobe.calculation";
import { computeFlightProgress } from "~/features/flight/model/calculation/flightProgress.calculation";
import { lifecycleSteps } from "~/features/flight/model/calculation/lifecycle.calculation";
import type { Flight } from "~/features/flight/model/flight.model";
import type { FlightPhase, FlightProgress } from "~/features/flight/model/flightProgress.model";
import { blockEventLabel, nextActionCaption } from "~/features/flight/model/mapper/blockEvents.mapper";
import { trackFlightPath } from "~/features/flight/model/mapper/trackingView.mapper";
import { TrackingView } from "~/features/flight/model/trackingView.model";
import { OperatorFin } from "~/features/operator/components/OperatorFin";
import { useParkingPosition } from "~/features/parking-position/hooks/useParkingPosition";
import { standName } from "~/features/parking-position/model/mapper/standName.mapper";
import { toHuman } from "~/i18n/translate";
import { useElementSize } from "~/shared/hooks/useElementSize";
import { isSameUtcDay } from "~/shared/lib/date";
import { skyPhaseAt } from "~/shared/lib/skyPhase";
import { formatDuration } from "~/shared/lib/time";
import { FormattedIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";
import { FormattedIcaoTime } from "~/shared/ui/Date/FormattedIcaoTime";
import { HERO_FIGURE, ON_SKY_MUTED } from "~/shared/ui/Layout/skyBandLayout";
import { CompactMapAttribution } from "~/shared/ui/Map/CompactMapAttribution";
import { MapAttribution } from "~/shared/ui/Map/MapAttribution";

const LocationGlobe = React.lazy(() =>
  import("~/features/flight/components/Dashboard/Main/Hero/LocationGlobe").then((module) => ({
    default: module.LocationGlobe,
  })),
);

const WIDE_HERO_MIN_WIDTH = 880;
const ONE_ROW_FIGURES_MIN_COLUMN_WIDTH = 544;
const ONE_ROW_DELAYED_FIGURES_MIN_COLUMN_WIDTH = 640;
const COMPACT_ROW_MIN_COLUMN_WIDTH = 350;
const STAND_ZOOM = 14.6;
const AIRPORT_ZOOM = 13;

const BLOCK_LABELS: Record<TimeProvenance, string> = {
  actual: "Block",
  estimated: "Est. block",
  scheduled: "Sched. block",
};

const REPLAY_LABELS: Record<FlightPhase, string> = {
  preflight: "Replay",
  enroute: "Replay the flight so far",
  arrived: "Replay the flight",
};

const ON_SKY_TEXT = "text-indigo-950 dark:text-indigo-200";

type Props = {
  flight: Flight;
};

function nauticalMiles(value: number): string {
  return Math.round(value).toLocaleString("en-US");
}

type ReferenceLabelProps = {
  event: BlockEvent;
  delayBelow: boolean;
};

function ReferenceLabel({ event, delayBelow }: ReferenceLabelProps) {
  return (
    <>
      {blockEventLabel(event)}
      {!isSameUtcDay(event.time, new Date()) && (
        <>
          {" · "}
          <FormattedIcaoDate date={event.time} />
        </>
      )}
      {delayBelow && (
        <span className="mt-1 flex empty:hidden">
          <DelayBadge minutes={event.delayMinutes} />
        </span>
      )}
    </>
  );
}

type DistanceFigureProps = {
  progress: FlightProgress;
};

function DistanceFigure({ progress }: DistanceFigureProps) {
  const live = progress.phase === "enroute" && progress.hasLivePosition;
  const figure = live ? progress.flownNm : progress.totalNm;
  const label = live
    ? `Flown · ${nauticalMiles(progress.remainingNm)} nm to go`
    : progress.phase === "arrived"
      ? "Flown"
      : "Great circle";

  return (
    <HeroFigure label={label}>
      {nauticalMiles(figure)}
      <span className={twMerge("ms-1 text-sm font-normal", ON_SKY_MUTED)}>nm</span>
    </HeroFigure>
  );
}

type BlockLabelProps = {
  block: BlockTimeSummary;
};

function BlockLabel({ block }: BlockLabelProps) {
  return (
    <>
      {BLOCK_LABELS[block.provenance]}
      {block.minutes !== block.scheduledMinutes && ` · sched ${formatDuration(block.scheduledMinutes)}`}
    </>
  );
}

type NextActionCaptionProps = {
  event: BlockEvent;
};

function NextActionCaption({ event }: NextActionCaptionProps) {
  useCountdown(event.time);

  return <span className={twMerge("text-xs", ON_SKY_MUTED)}>{nextActionCaption(event, new Date())}</span>;
}

type RegistrationLinkProps = {
  flight: Pick<Flight, "aircraft">;
  className?: string;
};

function RegistrationLink({ flight, className }: RegistrationLinkProps) {
  return (
    <AircraftRegistrationLink
      aircraftId={flight.aircraft.id}
      registration={flight.aircraft.registration}
      className={twMerge(
        "relative z-[1] font-mono text-xs underline-offset-2 hover:underline pointer-coarse:-my-3.5 pointer-coarse:py-3.5",
        ON_SKY_MUTED,
        className,
      )}
    />
  );
}

export function CurrentFlightHero({ flight }: Props) {
  return (
    <AdsbProvider>
      <CurrentFlightHeroContent flight={flight} />
    </AdsbProvider>
  );
}

function CurrentFlightHeroContent({ flight }: Props) {
  const { departureAirport, destinationAirport } = flight;
  const path = useLiveFlightPath(flight);
  const events = useFlightEvents(flight.id, flight.status);
  const progress = computeFlightProgress(flight, path);
  const { phase } = progress;
  const { ref: heroRef, width } = useElementSize<HTMLElement>();
  const [view, setView] = useState<LocationGlobeView>("globe");
  const [replay, setReplay] = useState(0);
  const [globeUnavailable, setGlobeUnavailable] = useState(false);
  const navigate = useNavigate();
  const [trackingProjection] = useMapProjection("map-projection.tracking");
  const orb = width > 0 && width < ORB_HERO_MAX_WIDTH;
  const stacked = width > 0 && width < WIDE_HERO_MIN_WIDTH && !orb;
  const { ref: columnRef, width: columnWidth } = useElementSize<HTMLDivElement>();
  const flightNumberSize = orb ? "text-5xl leading-[48px]" : "text-7xl leading-[64px]";

  const onGround = phase !== "enroute";
  const groundAirport = phase === "arrived" ? destinationAirport : departureAirport;
  const standId = phase === "arrived" ? flight.arrivalParkingPositionId : flight.departureParkingPositionId;
  const stand = useParkingPosition(onGround ? groundAirport.id : null, onGround ? standId : null);
  const standPosition = stand?.coordinates ?? null;

  const departure = useMemo(() => airportPosition(departureAirport), [departureAirport]);
  const destination = useMemo(() => airportPosition(destinationAirport), [destinationAirport]);
  const origin = useMemo(
    (): GlobeEndpoint => ({ position: departure, code: departureAirport.iataCode }),
    [departure, departureAirport],
  );
  const arrival = useMemo(
    (): GlobeEndpoint => ({ position: destination, code: destinationAirport.iataCode }),
    [destination, destinationAirport],
  );
  const globeFlight = useMemo(
    () => currentFlightGlobe(phase, departure, destination, path),
    [phase, departure, destination, path],
  );
  const ground = useMemo(
    (): LatLngTuple =>
      standPosition ? [standPosition.latitude, standPosition.longitude] : airportPosition(groundAirport),
    [standPosition, groundAirport],
  );

  const shownView = onGround && !orb ? view : "globe";
  const trackingPath = `/track/${flight.id}`;
  const openTracking = (origin: GlobeOrigin | null) => {
    if (origin !== null && !onGround && trackingProjection === "globe" && canMorphIntoTracking()) {
      openTrackingFromGlobe(navigate, trackFlightPath(flight.id, TrackingView.Cruise), flight, origin);
      return;
    }

    void navigate(trackingPath, { viewTransition: true });
  };
  const block = blockTimeSummary(flight.timesheet);
  const blockEvents = resolveBlockEvents(flight.timesheet);
  const reference = blockReference(blockEvents);
  const oneRowMinWidth =
    (reference.delayMinutes ?? 0) > 0 ? ONE_ROW_DELAYED_FIGURES_MIN_COLUMN_WIDTH : ONE_ROW_FIGURES_MIN_COLUMN_WIDTH;
  const figuresInPairs = columnWidth > 0 && columnWidth < oneRowMinWidth;
  const compactRow = orb && columnWidth >= COMPACT_ROW_MIN_COLUMN_WIDTH;
  const upcoming = nextAction(blockEvents);
  const nextStep = toHuman.flight.status.next(flight.status, flight.serviceType);
  const steps = lifecycleSteps(flight.status, flight.timesheet, events);
  const skyAirport = phase === "preflight" ? departureAirport : destinationAirport;
  const groundControl: GlobeGroundControl | null = onGround
    ? stand
      ? { label: `Show stand ${standName(stand.name)}`, title: `Stand ${standName(stand.name)}` }
      : { label: `Show ${groundAirport.iataCode}`, title: groundAirport.iataCode }
    : null;

  return (
    <section
      data-globe-frame={true}
      ref={heroRef}
      aria-labelledby="current-flight-title"
      data-sky={skyPhaseAt(skyAirport.timezone)}
      className="sky-band relative isolate mt-[calc(min(20cqw,120px)+8px)] flex flex-wrap rounded-2xl border border-indigo-300/60 @max-[480px]:mt-[108px] dark:border-indigo-300/20"
    >
      <div
        ref={columnRef}
        className={twMerge(
          "relative z-[2] flex min-w-0 grow flex-col px-8 pb-[22px] pt-7 max-sm:px-4 max-sm:pt-5",
          stacked || orb ? "basis-full" : "basis-0",
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <h2 id="current-flight-title" className={twMerge("text-xs font-bold uppercase tracking-wider", ON_SKY_TEXT)}>
            Current flight
          </h2>
          {!orb && <RegistrationLink flight={flight} />}
        </div>

        <div className="mt-4 flex flex-col">
          <p className={twMerge("flex min-w-0 items-center", orb ? "gap-3" : "gap-4")}>
            <span className={twMerge("shrink-0", orb ? "size-10" : "size-14")}>
              <OperatorFin operator={flight.operator} />
            </span>
            <span className={twMerge(HERO_FIGURE, flightNumberSize, "truncate tracking-tight")}>
              {flight.flightNumber}
            </span>
            {orb && <RegistrationLink flight={flight} className="ms-auto shrink-0 self-end pb-1.5" />}
          </p>
          <span className="mt-3 text-2xl font-bold leading-8 text-gray-900 dark:text-white">
            {departureAirport.city.name} to {destinationAirport.city.name}
          </span>
          <span className={twMerge("mt-0.5 text-sm", ON_SKY_TEXT)}>
            {departureAirport.name} · {destinationAirport.name}
          </span>
        </div>

        <dl
          className={twMerge(
            "mb-14 mt-7 flex flex-wrap gap-y-3.5",
            figuresInPairs && (compactRow ? COMPACT_FIGURE_ROW : PAIRED_FIGURES),
          )}
        >
          <HeroFigure label={<ReferenceLabel event={reference} delayBelow={figuresInPairs} />}>
            <span className="inline-flex items-center gap-2">
              <FormattedIcaoTime date={reference.time} />
              {!figuresInPairs && <DelayBadge minutes={reference.delayMinutes} />}
            </span>
          </HeroFigure>
          <DistanceFigure progress={progress} />
          <HeroFigure label={<BlockLabel block={block} />}>{formatDuration(block.minutes)}</HeroFigure>
        </dl>

        <div className="relative mt-auto flex flex-col gap-3 border-t border-indigo-900/15 pt-3.5 dark:border-indigo-200/20">
          <div aria-hidden={true} className="sky-band-clouds -inset-x-8 bottom-[calc(100%+1px)] max-sm:-inset-x-4" />
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
            <p className="text-base font-bold text-gray-900 dark:text-white">
              {toHuman.flight.status.phase(flight.status, flight.serviceType)}
            </p>
            {upcoming !== null && <NextActionCaption event={upcoming} />}
          </div>
          <div className="@container">
            <LifecycleTrack steps={steps} serviceType={flight.serviceType} tone="sky" labels="medium" />
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-3">
            {nextStep !== null && (
              <p className={twMerge("min-w-0 text-sm", ON_SKY_TEXT)}>
                Next step: <span className="font-semibold text-gray-900 dark:text-white">{nextStep}</span>
              </p>
            )}
            <Button color="indigo" as={Link} to={`/track/${flight.id}`} viewTransition className="ms-auto shrink-0">
              Manage
              <FaArrowRight className="ml-2 inline" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </div>

      <div
        className={twMerge(
          "relative aspect-[3/2] w-[min(600px,52%)] shrink-0 self-stretch",
          stacked && "order-first mx-auto w-full max-w-[600px] basis-full",
          orb && ORB_GLOBE,
        )}
      >
        {width > 0 && !globeUnavailable && (
          <Suspense fallback={null}>
            <LocationGlobe
              key={orb ? "orb" : "card"}
              destination={arrival}
              origin={origin}
              route={null}
              flight={globeFlight}
              ground={ground}
              groundZoom={standPosition ? STAND_ZOOM : AIRPORT_ZOOM}
              view={shownView}
              replay={replay}
              stacked={stacked}
              onUnavailable={() => setGlobeUnavailable(true)}
              link={{
                to: trackingPath,
                label: `Open the tracking map for ${flight.flightNumber}`,
                onIntent: warmTrackingGlobe,
                onOpen: openTracking,
              }}
              pin={
                <ParkedAircraftPin
                  aircraft={{ registration: flight.aircraft.registration, operator: flight.operator }}
                  standName={stand ? standName(stand.name) : null}
                />
              }
            />
          </Suspense>
        )}

        {orb && !globeUnavailable && <CompactMapAttribution className="bottom-[9px] right-[19px]" />}

        {!orb && !globeUnavailable && (
          <GlobeViewControls
            view={shownView}
            ground={groundControl}
            replayLabel={REPLAY_LABELS[phase]}
            onView={setView}
            onReplay={() => {
              setView("globe");
              setReplay((count) => count + 1);
            }}
          />
        )}

        {!orb && !globeUnavailable && (
          <MapAttribution className="bottom-2.5 right-3 z-[3] max-w-[calc(100%-10rem)] bg-transparent px-0 text-right text-xs text-indigo-900 dark:bg-transparent dark:text-indigo-200" />
        )}
      </div>
    </section>
  );
}
