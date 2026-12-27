import { useThemeMode } from "flowbite-react";
import type { LatLngTuple } from "leaflet";
import { type ReactNode, useMemo, useState } from "react";
import ReactDOMServer from "react-dom/server";
import { type MapSettings, useMapSettings } from "~/app-state/useMapSettings";
import type { Airport } from "~/features/airport";
import { useFirPolarLines } from "~/features/airspace/hooks/useFirPolarLines";
import { firBoundaryOverlay } from "~/features/airspace/model/mapper/firBoundaryOverlay.mapper";
import type { Diversion } from "~/features/diversion";
import type { AirportDotTone } from "~/features/flight/components/Map/Element/AirportDot";
import { AIRPORT_ZOOM, FLOWN_CLOSEST_ZOOM } from "~/features/flight/components/Map/Element/MapEventsHandler";
import {
  aircraftGlobeMarker,
  aircraftLabelGlobeMarker,
  airportGlobeMarkers,
} from "~/features/flight/components/Map/Globe/globeMarkers";
import { isAircraftAt } from "~/features/flight/model/calculation/aircraftAtAirport.calculation";
import { globeZoom } from "~/features/flight/model/calculation/globeAirportOverlay.calculation";
import { type Flight, type FlightPathElement, FlightStatus } from "~/features/flight/model/flight.model";
import {
  directRouteOverlay,
  diversionOverlay,
  flightPathOverlay,
} from "~/features/flight/model/mapper/globeTrackingOverlay.mapper";
import { useOceanicTrackDisplays } from "~/features/oceanic-track/hooks/useOceanicTrackDisplays";
import { useOceanicTracks } from "~/features/oceanic-track/hooks/useOceanicTracks";
import { showsOceanicTracks } from "~/features/oceanic-track/model/calculation/oceanicTrackOverlay.calculation";
import { oceanicTrackOverlay } from "~/features/oceanic-track/model/mapper/oceanicTrackOverlay.mapper";
import {
  fixGlobeMarkers,
  hoveredFixKey,
  ringAirportGlobeMarkers,
  ringTitleGlobeMarkers,
  selectableFixOrdinal,
} from "~/features/route/components/Chart/routeGlobeMarkers";
import type { RouteBriefingState } from "~/features/route/hooks/useRouteBriefing";
import { globeRouteFrame, globeRouteScene } from "~/features/route/model/calculation/globeRouteOverlay.calculation";
import { FIX_TARGET_LAYER } from "~/features/route/model/globeRouteOverlay.model";
import { globeEtopsRingsOverlay, globeRouteOverlay } from "~/features/route/model/mapper/globeRouteOverlay.mapper";
import { emphasisOf, hasEtopsRings, hasFiledWaypoints } from "~/shared/lib/flightData";
import type { GlobeInsets } from "~/shared/lib/globeCamera";
import { type GlobeOverlay, mergeOverlays } from "~/shared/lib/globeStyle";
import type { MapCameraView } from "~/shared/lib/mapCameraView";
import type { MapFocus } from "~/shared/lib/mapFocus";
import {
  type GlobeCameraState,
  type GlobeCameraTarget,
  type GlobeEntryCamera,
  GlobeMap,
  type GlobeMarker,
} from "~/shared/ui/Globe/GlobeMap";

const NO_MARKERS: GlobeMarker[] = [];

type Props = {
  flight: Flight;
  diversion?: Diversion | null;
  flightPath: FlightPathElement[];
  aircraftPath?: FlightPathElement[];
  plannedRoute?: RouteBriefingState | null;
  insets: GlobeInsets;
  initialView?: MapCameraView | null;
  onViewChange?: (view: MapCameraView) => void;
  onFixClick?: (ordinal: number) => void;
  focus?: MapFocus | null;
  aircraftLabel?: ReactNode;
  withAirspace?: boolean;
  entryCamera?: GlobeEntryCamera | null;
  onCameraChange?: (camera: GlobeCameraState) => void;
  onReady?: () => void;
  /** Marks the page adds to the map, such as the airports it lists. */
  pageMarkers?: GlobeMarker[];
  /** Left to the page when it marks the ETOPS airports itself. */
  marksEtopsAirports?: boolean;
  openAirportId?: string | null;
  /** Left out where the flight's own airports open nothing. */
  onAirportClick?: (airportId: string) => void;
  // Classes for the globe's container, for a page that lays its own background behind it
  className?: string;
};

const NO_OVERLAY: GlobeOverlay = { sources: {}, layers: [] };

function airportPosition(airport: Airport): LatLngTuple {
  return [airport.location.latitude, airport.location.longitude];
}

function followTarget(
  settings: MapSettings,
  routePoints: LatLngTuple[],
  aircraft: FlightPathElement | undefined,
  departure: Airport,
  destination: Airport,
): GlobeCameraTarget | null {
  if (!settings.autoCenter) return null;

  switch (settings.centerOn) {
    case "route":
      return { key: "route", kind: "fit", points: routePoints };
    case "flown":
      return aircraft === undefined
        ? { key: "route", kind: "fit", points: routePoints }
        : {
            key: "flown",
            kind: "fit",
            points: [airportPosition(departure), [aircraft.latitude, aircraft.longitude]],
            maxZoom: globeZoom(FLOWN_CLOSEST_ZOOM),
          };
    case "aircraft":
      return aircraft === undefined
        ? { key: "route", kind: "fit", points: routePoints }
        : { key: "aircraft", kind: "point", position: [aircraft.latitude, aircraft.longitude] };
    case "departure":
      return { key: "departure", kind: "point", position: airportPosition(departure), zoom: globeZoom(AIRPORT_ZOOM) };
    case "destination":
      return {
        key: "destination",
        kind: "point",
        position: airportPosition(destination),
        zoom: globeZoom(AIRPORT_ZOOM),
      };
  }
}

export function FlightGlobeMap({
  flight,
  diversion = null,
  flightPath,
  aircraftPath = flightPath,
  plannedRoute = null,
  insets,
  initialView = null,
  onViewChange,
  onFixClick,
  focus = null,
  aircraftLabel,
  withAirspace = false,
  entryCamera = null,
  onCameraChange,
  onReady,
  pageMarkers = NO_MARKERS,
  marksEtopsAirports = true,
  openAirportId = null,
  onAirportClick,
  className,
}: Props) {
  const { computedMode } = useThemeMode();
  const { mapSettings, stopFollowing } = useMapSettings();
  const [hoveredFix, setHoveredFix] = useState<string | null>(null);
  const { departureAirport, destinationAirport } = flight;
  const diversionAirport = diversion?.airport ?? null;

  const briefing = plannedRoute?.briefing ?? null;
  const showsRoute = hasFiledWaypoints(briefing) && mapSettings.routeDisplay !== "hide";
  const showsEtopsRings = hasEtopsRings(briefing) && mapSettings.etopsDisplay !== "hide";
  const routeEmphasis = emphasisOf(mapSettings.routeDisplay);
  const ringsEmphasis = emphasisOf(mapSettings.etopsDisplay);
  const greatCircleDisplay = mapSettings.greatCircleDisplay;
  const routeAirports = plannedRoute?.airports;
  const insights = plannedRoute?.insights;
  const runways = plannedRoute?.runways;
  const selectedOrdinal = plannedRoute?.selectedOrdinal ?? null;
  const lastPoint = flightPath.at(-1);
  const isInAir = flight.status === FlightStatus.InCruise;
  const firDisplay = withAirspace ? mapSettings.firDisplay : "hide";
  const firPolarLines = useFirPolarLines(firDisplay !== "hide");
  const trackDisplays = useOceanicTrackDisplays(withAirspace);
  const tracks = useOceanicTracks(showsOceanicTracks(trackDisplays));

  const scene = useMemo(() => {
    const needsScene = showsRoute || showsEtopsRings;
    if (!needsScene || briefing === null || routeAirports === undefined || insights === undefined || !runways) {
      return null;
    }

    return globeRouteScene({
      briefing,
      airports: routeAirports,
      insights,
      runways,
      selectedOrdinal,
      aircraft: isInAir && lastPoint !== undefined ? [lastPoint.latitude, lastPoint.longitude] : null,
    });
  }, [showsRoute, showsEtopsRings, briefing, routeAirports, insights, runways, selectedOrdinal, isInAir, lastPoint]);

  const overlay = useMemo(
    () =>
      mergeOverlays(
        firBoundaryOverlay(firDisplay, computedMode === "dark" ? "dark" : "light", firPolarLines),
        oceanicTrackOverlay(trackDisplays, computedMode === "dark" ? "dark" : "light", tracks),
        greatCircleDisplay === "hide"
          ? NO_OVERLAY
          : directRouteOverlay(departureAirport, destinationAirport, emphasisOf(greatCircleDisplay)),
        scene === null || !showsEtopsRings ? NO_OVERLAY : globeEtopsRingsOverlay(scene, computedMode, ringsEmphasis),
        scene === null || !showsRoute ? NO_OVERLAY : globeRouteOverlay(scene, computedMode, routeEmphasis),
        diversionAirport === null ? NO_OVERLAY : diversionOverlay(departureAirport, diversionAirport),
        flightPathOverlay(flightPath, computedMode),
      ),
    [
      firDisplay,
      firPolarLines,
      trackDisplays,
      tracks,
      greatCircleDisplay,
      scene,
      showsRoute,
      showsEtopsRings,
      routeEmphasis,
      ringsEmphasis,
      computedMode,
      departureAirport,
      destinationAirport,
      diversionAirport,
      flightPath,
    ],
  );

  const aircraftLabelHtml = useMemo(
    () => (aircraftLabel === undefined ? null : ReactDOMServer.renderToString(aircraftLabel)),
    [aircraftLabel],
  );

  const markers = useMemo(() => {
    const at = aircraftPath.at(-1);
    const aircraft = aircraftGlobeMarker(aircraftPath);
    const label = aircraftLabelHtml === null ? null : aircraftLabelGlobeMarker(aircraftPath, aircraftLabelHtml);

    const airportMarkers = (airport: Airport, tone: AirportDotTone) =>
      airportGlobeMarkers(
        airport,
        tone,
        isAircraftAt(airport, at),
        airport.id === openAirportId,
        onAirportClick && (() => onAirportClick(airport.id)),
      );

    return [
      ...airportMarkers(departureAirport, "flight"),
      ...airportMarkers(destinationAirport, "flight"),
      ...(diversionAirport === null ? [] : airportMarkers(diversionAirport, "diversion")),
      ...(showsRoute && scene !== null ? fixGlobeMarkers(scene, routeEmphasis, hoveredFix, onFixClick) : []),
      ...(showsEtopsRings && scene !== null && marksEtopsAirports ? ringAirportGlobeMarkers(scene, ringsEmphasis) : []),
      ...(showsEtopsRings && scene !== null ? ringTitleGlobeMarkers(scene, ringsEmphasis) : []),
      ...(aircraft === null ? [] : [aircraft]),
      ...(label === null ? [] : [label]),
      ...pageMarkers,
    ] satisfies GlobeMarker[];
  }, [
    departureAirport,
    destinationAirport,
    diversionAirport,
    scene,
    showsRoute,
    showsEtopsRings,
    routeEmphasis,
    ringsEmphasis,
    aircraftPath,
    aircraftLabelHtml,
    hoveredFix,
    onFixClick,
    pageMarkers,
    marksEtopsAirports,
    openAirportId,
    onAirportClick,
  ]);

  const routePoints = useMemo(
    (): LatLngTuple[] => [
      airportPosition(departureAirport),
      airportPosition(destinationAirport),
      ...(diversionAirport === null ? [] : [airportPosition(diversionAirport)]),
      ...(scene === null || !showsRoute ? [] : globeRouteFrame(scene)),
      ...(lastPoint === undefined ? [] : [[lastPoint.latitude, lastPoint.longitude] satisfies LatLngTuple]),
    ],
    [departureAirport, destinationAirport, diversionAirport, scene, showsRoute, lastPoint],
  );

  const target = useMemo(
    () => followTarget(mapSettings, routePoints, lastPoint, departureAirport, destinationAirport),
    [mapSettings, routePoints, lastPoint, departureAirport, destinationAirport],
  );
  const initialTarget = useMemo(
    (): GlobeCameraTarget => ({ key: "route", kind: "fit", points: routePoints }),
    [routePoints],
  );

  return (
    <GlobeMap
      overlay={overlay}
      target={target}
      initialTarget={initialTarget}
      clickableLayer={FIX_TARGET_LAYER}
      onFeatureHover={(properties) => setHoveredFix(hoveredFixKey(properties))}
      isFeatureClickable={(properties) => selectableFixOrdinal(properties) !== null}
      onFeatureClick={
        onFixClick &&
        ((properties) => {
          const ordinal = selectableFixOrdinal(properties);
          if (ordinal !== null) {
            onFixClick(ordinal);
          }
        })
      }
      insets={insets}
      markers={markers}
      onUserPan={stopFollowing}
      initialView={initialView}
      onViewChange={onViewChange}
      focus={focus}
      basemapLabels={firDisplay === "hide"}
      entryCamera={entryCamera}
      onCameraChange={onCameraChange}
      onReady={onReady}
      className={className}
    />
  );
}
