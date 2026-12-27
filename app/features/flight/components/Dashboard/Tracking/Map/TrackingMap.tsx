import type { LatLngTuple } from "leaflet";
import React, { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { type MapIntent, MapSettingsProvider, useMapSettings } from "~/app-state/useMapSettings";
import { AirportWindow } from "~/features/flight/components/Dashboard/Tracking/Map/AirportWindow";
import { AirportDots, airportDots } from "~/features/flight/components/Dashboard/Tracking/Map/airportDots";
import { takeTrackingGlobeEntry } from "~/features/flight/components/Dashboard/Tracking/Map/globeEntry";
import { RouteSearch } from "~/features/flight/components/Dashboard/Tracking/Map/RouteSearch";
import {
  ProfileToggle,
  TrackingProfile,
} from "~/features/flight/components/Dashboard/Tracking/Profile/TrackingProfile";
import { useVerticalProfile } from "~/features/flight/components/Dashboard/Tracking/Profile/useVerticalProfile";
import { FloatingWindow } from "~/features/flight/components/Dashboard/Tracking/View/FloatingWindow";
import type { Lift } from "~/features/flight/components/Dashboard/Tracking/View/viewLeaving";
import { FlightRouteMap } from "~/features/flight/components/Map/Box/FlightRouteMap";
import { MapFixCard } from "~/features/flight/components/Map/Box/Overlay/MapFixCard";
import { MapShareLinks } from "~/features/flight/components/Map/Box/Overlay/MapShareLinks";
import { RouteMapFilters } from "~/features/flight/components/Map/Box/Overlay/RouteMapFilters";
import type { MapAirports } from "~/features/flight/hooks/useMapAirports";
import { type MapProjection, useMapProjection } from "~/features/flight/hooks/useMapProjection";
import { type MapType, useMapType } from "~/features/flight/hooks/useMapType";
import { useTrackedFlight } from "~/features/flight/hooks/useTrackedFlight";
import { viewAround } from "~/features/flight/model/calculation/crossingView.calculation";
import { enRouteFixes, oceanicFixes } from "~/features/flight/model/calculation/routeMilestones.calculation";
import type { Flight } from "~/features/flight/model/flight.model";
import { canShareFlight } from "~/features/flight/model/policy/flight.policy";
import type { MapAirport } from "~/features/flight/model/routeSearch.model";
import { CROSSING, FLOWN_SO_FAR } from "~/features/flight/model/trackingView.model";
import { useRouteBriefingState } from "~/features/route/hooks/useRouteBriefing";
import type { OceanicTrack, PlannedRouteFix } from "~/features/route/model/route.model";
import { hasEtopsRings, hasFiledWaypoints } from "~/shared/lib/flightData";
import type { MapCameraView } from "~/shared/lib/mapCameraView";
import type { MapFocus, MapFocusInsets } from "~/shared/lib/mapFocus";
import type { GlobeEntryCamera } from "~/shared/ui/Globe/GlobeMap";

const FlightRouteGlobeMap = React.lazy(() =>
  import("~/features/flight/components/Map/Box/FlightRouteGlobeMap").then((module) => ({
    default: module.FlightRouteGlobeMap,
  })),
);

const NO_INSETS = { top: 0, right: 0, bottom: 0 };
const FIX_ZOOM = 6;

/** What the search and the airport window cover of a wide map, so an airport is centred beside them. */
const WINDOW_WIDTH_PX = 364;
const WIDE_MAP_PX = 720;

const CONTROLS_HEIGHT_PX = 68;

const NO_FIXES: PlannedRouteFix[] = [];
const NO_TRACKS: OceanicTrack[] = [];

type Props = {
  flight: Flight;
  /** Shows the ocean crossing with its diversion airports rather than the whole route. */
  isCrossing: boolean;
  /** Offers the search and the diversion airports. */
  hasPlaces: boolean;
  airports: MapAirports;
  openAirportId: string | null;
  onOpenAirport: (airportId: string | null) => void;
  /** Takeoff, when this map goes on from where the airport's map pulled back to. */
  lift: Lift | null;
};

type MapSize = {
  width: number;
  height: number;
};

type Opening = {
  view: MapCameraView | null;
};

function toPoint({ latitude, longitude }: MapAirport["location"]): LatLngTuple {
  return [latitude, longitude];
}

/** The filed route says more than the straight way beside it. */
function withoutGreatCircle(intent: MapIntent): MapIntent {
  return { ...intent, layers: { ...intent.layers, greatCircleDisplay: "hide" } };
}

function MapLoading() {
  return <div className="h-full w-full animate-pulse bg-gray-100 motion-reduce:animate-none dark:bg-gray-900" />;
}

function TrackingMapBox({ flight, isCrossing, hasPlaces, airports, openAirportId, onOpenAirport, lift }: Props) {
  const { diversion } = useTrackedFlight();
  const route = useRouteBriefingState();
  const { mapSettings, stopFollowing } = useMapSettings();
  const profile = useVerticalProfile(flight);
  const [projection, setProjection] = useMapProjection("map-projection.tracking");
  const [mapType, setMapType] = useMapType();
  const isGlobe = projection === "globe" && mapType === "basic";
  const frame = useRef<HTMLDivElement>(null);
  const view = useRef<MapCameraView | null>(null);
  const [size, setSize] = useState<MapSize | null>(null);
  const [opening, setOpening] = useState<Opening | null>(null);
  const [wasCrossing, setWasCrossing] = useState(isCrossing);
  const [focus, setFocus] = useState<MapFocus | null>(null);
  const [isFixCardOpen, setIsFixCardOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [coveredHeight, setCoveredHeight] = useState(0);
  const [cursorIndex, setCursorIndex] = useState<number | null>(null);
  const [globeEntry] = useState(() => takeTrackingGlobeEntry(flight.id));

  const fixes = route.briefing?.route.fixes ?? NO_FIXES;
  const crossing = route.briefing?.oceanicCrossing;
  const crossingPoints = useMemo(
    () => [...oceanicFixes(fixes, crossing).map(toPoint), ...airports.etops.map(({ location }) => toPoint(location))],
    [fixes, crossing, airports.etops],
  );
  const crossingView = size === null ? null : viewAround(crossingPoints, size.width, size.height);

  useLayoutEffect(() => {
    if (frame.current !== null) {
      setSize({ width: frame.current.clientWidth, height: frame.current.clientHeight });
    }
  }, []);

  // A map opened on the crossing waits for the route: it cannot tell what to show before.
  if (opening === null && size !== null && (!isCrossing || (route.isSettled && !route.loading))) {
    setOpening({ view: isCrossing ? crossingView : null });
  }

  if (wasCrossing !== isCrossing) {
    setWasCrossing(isCrossing);
    setIsFixCardOpen(false);
    if (isCrossing && crossingView !== null && mapSettings.mode === "auto") {
      setFocus({ position: crossingView.center, zoom: crossingView.zoom, insets: NO_INSETS });
    }
  }

  // The flight brings its own airports, so they open without the list of every airport.
  const own: MapAirport[] = [
    flight.departureAirport,
    flight.destinationAirport,
    ...(diversion === null ? [] : [diversion.airport]),
  ];
  const openAirport = [...own, ...airports.all].find(({ id }) => id === openAirportId) ?? null;
  const besideTheWindow = useCallback((): MapFocusInsets => {
    const isWide = (frame.current?.clientWidth ?? 0) >= WIDE_MAP_PX;
    return { ...NO_INSETS, left: isWide ? WINDOW_WIDTH_PX : 0 };
  }, []);
  const lastFocused = useRef<string | null>(null);

  useEffect(() => {
    if (openAirport?.id === lastFocused.current) return;

    lastFocused.current = openAirport?.id ?? null;
    if (openAirport === null) return;

    stopFollowing();
    setIsFixCardOpen(false);
    setFocus({
      position: toPoint(openAirport.location),
      zoom: null,
      insets: besideTheWindow(),
    });
  }, [openAirport, stopFollowing, besideTheWindow]);

  const dotted = useMemo(() => {
    if (!hasPlaces) return [];

    const ends = [flight.departureAirport.id, flight.destinationAirport.id];
    const isListed = openAirport === null || airports.etops.some(({ id }) => id === openAirport.id);

    return (isListed ? airports.etops : [...airports.etops, openAirport]).filter(({ id }) => !ends.includes(id));
  }, [hasPlaces, airports.etops, openAirport, flight.departureAirport.id, flight.destinationAirport.id]);
  const dots = useMemo(() => airportDots(dotted, openAirportId, onOpenAirport), [dotted, openAirportId, onOpenAirport]);

  const rememberView = useCallback((next: MapCameraView) => {
    view.current = next;
  }, []);
  const toggleAirport = useCallback(
    (airportId: string) => onOpenAirport(airportId === openAirportId ? null : airportId),
    [onOpenAirport, openAirportId],
  );
  const { select } = route;
  const openFixCard = useCallback(
    (ordinal: number) => {
      select(ordinal);
      onOpenAirport(null);
      setIsFixCardOpen(true);
    },
    [select, onOpenAirport],
  );
  const showFix = (fix: PlannedRouteFix) => {
    stopFollowing();
    openFixCard(fix.ordinal);
    setFocus({ position: [fix.latitude, fix.longitude], zoom: FIX_ZOOM, insets: besideTheWindow() });
  };
  const showTrack = ({ fixes: trackFixes }: OceanicTrack) => {
    const around = size === null ? null : viewAround(trackFixes.map(toPoint), size.width, size.height);
    onOpenAirport(null);
    if (around === null) return;
    stopFollowing();
    setFocus({ position: around.center, zoom: around.zoom, insets: NO_INSETS });
  };

  const changeProjection = (next: MapProjection) => {
    setProjection(next);
    if (next === "globe") setMapType("basic");
  };
  const changeMapType = (next: MapType) => {
    setMapType(next);
    if (next === "professional") setProjection("mercator");
  };
  const toggleProfile = () => {
    setIsProfileOpen((isOpen) => !isOpen);
    setCursorIndex(null);
  };

  const { path } = profile;
  const showsProfile = isProfileOpen && profile.isDrawable;
  const aircraftPath = useMemo(
    () => (cursorIndex === null ? path : path.slice(0, cursorIndex + 1)),
    [path, cursorIndex],
  );
  const insets = useMemo(() => ({ top: 0, bottom: coveredHeight + CONTROLS_HEIGHT_PX }), [coveredHeight]);
  // Only a map that follows the route would leave the runway again once it has taken over.
  const [entryCamera] = useState((): GlobeEntryCamera | null => {
    if (lift !== null && mapSettings.autoCenter) return lift.camera;

    return globeEntry === null
      ? null
      : { key: "dashboard-globe", read: globeEntry.camera, release: globeEntry.release };
  });
  const mapProps = {
    marksEtopsAirports: !hasPlaces,
    flight,
    diversion,
    flightPath: path,
    aircraftPath,
    insets,
    initialView: view.current ?? opening?.view ?? null,
    onViewChange: rememberView,
    onFixClick: openFixCard,
    openAirportId,
    onAirportClick: toggleAirport,
    focus,
  };

  return (
    <div ref={frame} className="relative h-full w-full">
      {opening === null ? (
        <MapLoading />
      ) : isGlobe ? (
        <Suspense fallback={<MapLoading />}>
          <FlightRouteGlobeMap {...mapProps} entryCamera={entryCamera} onReady={globeEntry?.ready} pageMarkers={dots} />
        </Suspense>
      ) : (
        <FlightRouteMap {...mapProps} mapType={mapType}>
          <AirportDots airports={dotted} openId={openAirportId} onToggle={onOpenAirport} />
        </FlightRouteMap>
      )}
      <div
        data-covered={showsProfile}
        style={{ maxHeight: `calc(100% - ${coveredHeight + CONTROLS_HEIGHT_PX + 24}px)` }}
        className="pointer-events-none absolute start-3 top-3 z-30 flex w-88 max-w-[calc(100%-1.5rem)] flex-col items-start gap-2 data-[covered=true]:max-lg:hidden [&>*]:pointer-events-auto [&>search]:shrink-0"
      >
        {hasPlaces && (
          <RouteSearch
            etopsAirports={airports.etops}
            airports={airports.all}
            fixes={enRouteFixes(fixes)}
            tracks={crossing?.tracks ?? NO_TRACKS}
            openAirport={openAirport}
            onOpenAirport={onOpenAirport}
            onShowFix={showFix}
            onShowTrack={showTrack}
          />
        )}
        {openAirport === null ? (
          <MapFixCard
            isOpen={isFixCardOpen}
            mapRef={frame}
            bottomInset={coveredHeight + CONTROLS_HEIGHT_PX}
            onClose={() => setIsFixCardOpen(false)}
            onFocus={setFocus}
          />
        ) : (
          <AirportWindow
            key={openAirport.id}
            airport={openAirport}
            plan={route.briefing?.etops?.airports.find(({ airportId }) => airportId === openAirport.id) ?? null}
            aircraft={path.at(-1) ?? null}
            onClose={() => onOpenAirport(null)}
          />
        )}
      </div>
      <div className="absolute end-3 bottom-3 z-10 flex items-end gap-2">
        {canShareFlight(flight) && <MapShareLinks flightId={flight.id} />}
        {profile.isDrawable && <ProfileToggle isOpen={showsProfile} onToggle={toggleProfile} />}
        <RouteMapFilters
          className="relative"
          projection={isGlobe ? "globe" : "mercator"}
          onProjectionChange={changeProjection}
          mapType={mapType}
          onMapTypeChange={changeMapType}
          hasFiledRoute={hasFiledWaypoints(route.briefing)}
          hasEtopsRings={hasEtopsRings(route.briefing)}
        />
      </div>
      {showsProfile && (
        <FloatingWindow onCover={setCoveredHeight}>
          <TrackingProfile
            profile={profile}
            cursorIndex={cursorIndex}
            onCursorChange={setCursorIndex}
            onClose={toggleProfile}
          />
        </FloatingWindow>
      )}
    </div>
  );
}

/** The route's map in the air: one map for the cruise and the crossing, so it glides from one to the other. */
export function TrackingMap(props: Props) {
  const { briefing } = useRouteBriefingState();
  const phase = props.isCrossing ? CROSSING : FLOWN_SO_FAR;
  const isRouteFiled = hasFiledWaypoints(briefing);
  const intent = useMemo(() => (isRouteFiled ? withoutGreatCircle(phase) : phase), [phase, isRouteFiled]);

  return (
    <MapSettingsProvider intent={intent}>
      <TrackingMapBox {...props} />
    </MapSettingsProvider>
  );
}
