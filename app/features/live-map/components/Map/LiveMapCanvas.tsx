import "~/shared/lib/maplibreSetup";
import { useThemeMode } from "flowbite-react";
import type { LatLngTuple } from "leaflet";
import { type GeoJSONSource, type MapGeoJSONFeature, Map as MapLibreMap, Marker } from "maplibre-gl";
import { type ReactNode, use, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LuMinus, LuPlus } from "react-icons/lu";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import { MapProjectionSwitch } from "~/features/flight/components/Map/Element/MapProjectionSwitch";
import type { MapProjection } from "~/features/flight/hooks/useMapProjection";
import { AIRCRAFT_PATH } from "~/features/live-map/components/Map/aircraftGlyph";
import { LiveAirportChart } from "~/features/live-map/components/Map/LiveAirportChart";
import { LiveFlightLabel } from "~/features/live-map/components/Map/LiveFlightLabel";
import { airportFrame, type FrameRoom } from "~/features/live-map/model/calculation/airportFrame.calculation";
import { placeLabels } from "~/features/live-map/model/calculation/labelPlacement.calculation";
import { isDrawn } from "~/features/live-map/model/calculation/livePhase.calculation";
import type { TrackPosition } from "~/features/live-map/model/calculation/liveTrack.calculation";
import {
  type ChartedAirport,
  type LabelCandidate,
  type LiveAirportAnchor,
  type LiveFlight,
  type LiveMapFocus,
  type LiveMapFrame,
  type LiveMapInsets,
  type LiveView,
  LiveViewCause,
  type LiveViewChange,
  type ScreenBox,
} from "~/features/live-map/model/liveMap.model";
import { type LiveAirportOverlay, liveAirportLayers } from "~/features/live-map/model/mapper/liveAirportLayers.mapper";
import {
  AIRCRAFT_IMAGE,
  AIRCRAFT_SOURCE,
  AIRPORT_CLUSTER_LAYER,
  AIRPORT_CLUSTER_MAX_ZOOM,
  AIRPORT_CLUSTER_RADIUS,
  AIRPORT_POINT_LAYER,
  AIRPORT_SOURCE,
  aircraftCollection,
  airportCollection,
  CLICKABLE_LAYERS,
  hasTextGlyphs,
  liveMapLayers,
  liveMapStyle,
  SELECTED_AIRCRAFT_SOURCE,
  SELECTED_AIRPORT_SOURCE,
  SELECTED_TRACK_SOURCE,
  selectedAircraftCollection,
  selectedAirportCollection,
  selectedTrackCollection,
} from "~/features/live-map/model/mapper/liveMapLayers.mapper";
import { operatorFinUrl } from "~/features/operator/components/OperatorFin";
import { SHELL_BARS_QUERY } from "~/shared/hooks/useMediaQuery";
import { globeCamera, minimumGlobeZoom } from "~/shared/lib/globeCamera";
import type { GlobeStyle } from "~/shared/lib/globeStyle";
import { type BasemapTheme, loadBasemapStyles, OFFLINE_BASEMAP_STYLES } from "~/shared/lib/versatilesBasemap";
import { TRACKPAD_ZOOM_RATE, WHEEL_ZOOM_RATE } from "~/shared/lib/wheelZoom";
import { facesCamera } from "~/shared/ui/Globe/screenProjection";
import { CompactMapAttribution } from "~/shared/ui/Map/CompactMapAttribution";
import { MapAttribution } from "~/shared/ui/Map/MapAttribution";

const AIRCRAFT_IMAGE_SIZE = 64;
const MAX_ZOOM = 17;
const FRAME_MOST_ZOOM = 16;
const FRAME_MARGIN = 32;
const CONTROLS_WIDTH = 64;
const OPENING_CENTER: [number, number] = [-30, 45];
const OPENING_ZOOM = 2.4;
const FIT_MARGIN = 48;
const FIT_MOST_ZOOM = 5;
const HIT_RADIUS = 8;
const PAN_MS = 700;
const EDGE = 8;
const POINT_BOX = 12;
const CARD_GAP = 14;
const CARD_TOP = 16;
const CARD_TOP_UNDER_CONTROLS = 76;
const TOP_CONTROLS: ScreenBox = { left: -232, top: 0, width: 232, height: 72 };
const CONTROLS_BOTTOM = 36;
const ATTRIBUTION_WIDTH = 300;
const ATTRIBUTION_HEIGHT = 28;
const COMPACT_ATTRIBUTION = 52;
const PROJECTION_SWITCH_HEIGHT = 36;
const BOTTOM_CONTROLS_WIDTH = 216;
const BOTTOM_CONTROLS_HEIGHT = 156;
const LABEL_HEIGHT = 34;
const LABEL_FIN_WIDTH = 32;
const LABEL_FRAME_WIDTH = 18;
const CHART_CONTROLS = ".chart-taxiway-plate";
const FLIGHT_CHARACTER_WIDTH = 8.6;
const REGISTRATION_CHARACTER_WIDTH = 7.3;

type Props = {
  flights: LiveFlight[];
  airports: AirportMarker[];
  selected: LiveFlight | null;
  selectedTrack: TrackPosition[];
  selectedAirport: AirportMarker | null;
  labelled: LiveFlight[];
  projection: MapProjection;
  insets: LiveMapInsets;
  focus: LiveMapFocus | null;
  airportCard: ReactNode;
  airportOverlay: LiveAirportOverlay;
  airportAnchor: LiveAirportAnchor | null;
  charted: ChartedAirport | null;
  airportFrame: LiveMapFrame | null;
  onProjectionChange: (projection: MapProjection) => void;
  onSelectFlight: (flightId: string) => void;
  onSelectAirport: (icaoCode: string) => void;
  onChartClick: (icaoCode: string) => void;
  onEmptyClick: () => void;
  onViewChange: (change: LiveViewChange) => void;
};

type Area = ScreenBox & {
  right: number;
  bottom: number;
};

function aircraftImage(): ImageData {
  const canvas = document.createElement("canvas");
  canvas.width = AIRCRAFT_IMAGE_SIZE;
  canvas.height = AIRCRAFT_IMAGE_SIZE;
  const context = canvas.getContext("2d");

  if (context === null) {
    return new ImageData(AIRCRAFT_IMAGE_SIZE, AIRCRAFT_IMAGE_SIZE);
  }

  context.scale(AIRCRAFT_IMAGE_SIZE / 24, AIRCRAFT_IMAGE_SIZE / 24);
  context.fillStyle = "#ffffff";
  context.fill(new Path2D(AIRCRAFT_PATH));

  return context.getImageData(0, 0, AIRCRAFT_IMAGE_SIZE, AIRCRAFT_IMAGE_SIZE);
}

function addAircraftImage(map: MapLibreMap) {
  if (!map.hasImage(AIRCRAFT_IMAGE)) {
    map.addImage(AIRCRAFT_IMAGE, aircraftImage(), { sdf: true, pixelRatio: 2 });
  }
}

function geoJsonSource(map: MapLibreMap, id: string): GeoJSONSource | undefined {
  return map.getSource<GeoJSONSource>(id);
}

function themeOf(mode: string): BasemapTheme {
  return mode === "dark" ? "dark" : "light";
}

type AimedFocus = {
  key: number;
  until: number;
};

function freeArea(map: MapLibreMap, insets: LiveMapInsets): Area {
  const container = map.getContainer();
  const width = container.clientWidth;
  const height = container.clientHeight;
  const left = Math.min(insets.left, width);
  const bottom = Math.max(height - insets.bottom, 0);

  return { left, top: 0, width: width - left, height: bottom, right: width, bottom };
}

function cardBottom(card: HTMLDivElement | null, container: HTMLElement): number {
  if (card === null) return 0;

  return card.getBoundingClientRect().bottom - container.getBoundingClientRect().top + EDGE;
}

function screenPoint(map: MapLibreMap, latitude: number, longitude: number) {
  return map.project([longitude, latitude]);
}

function isShown(map: MapLibreMap, area: Area, latitude: number, longitude: number): boolean {
  const point = screenPoint(map, latitude, longitude);

  if (point.x < area.left || point.x > area.right || point.y < area.top || point.y > area.bottom) {
    return false;
  }

  if (map.getProjection()?.type !== "globe") {
    return true;
  }

  return facesCamera(([lat, lng]: LatLngTuple) => screenPoint(map, lat, lng), [latitude, longitude], point);
}

function viewOf(map: MapLibreMap, flights: LiveFlight[], airports: AirportMarker[], insets: LiveMapInsets): LiveView {
  const area = freeArea(map, insets);

  return {
    flightIds: new Set(
      flights
        .filter((flight) => isShown(map, area, flight.position.latitude, flight.position.longitude))
        .map((flight) => flight.id),
    ),
    airportIcaoCodes: new Set(
      airports
        .filter((airport) => isShown(map, area, airport.location.latitude, airport.location.longitude))
        .map((airport) => airport.icaoCode),
    ),
  };
}

function cameraOf(map: MapLibreMap): Pick<LiveViewChange, "zoom" | "center"> {
  const { lat, lng } = map.getCenter();

  return { zoom: map.getZoom(), center: { latitude: lat, longitude: lng } };
}

function labelWidth(flight: LiveFlight, hasFin: boolean): number {
  const text = Math.max(
    flight.flightNumber.length * FLIGHT_CHARACTER_WIDTH,
    flight.registration.length * REGISTRATION_CHARACTER_WIDTH,
  );

  return Math.ceil(text + LABEL_FRAME_WIDTH + (hasFin ? LABEL_FIN_WIDTH : 0));
}

function pointBox(x: number, y: number): ScreenBox {
  return { left: x - POINT_BOX / 2, top: y - POINT_BOX / 2, width: POINT_BOX, height: POINT_BOX };
}

function controlBoxes(area: Area, desktop: boolean): ScreenBox[] {
  const bottomControls = {
    left: area.right - BOTTOM_CONTROLS_WIDTH,
    top: area.bottom - BOTTOM_CONTROLS_HEIGHT,
    width: BOTTOM_CONTROLS_WIDTH,
    height: BOTTOM_CONTROLS_HEIGHT,
  };

  if (!desktop) {
    return [
      bottomControls,
      { left: area.right - COMPACT_ATTRIBUTION, top: 0, width: COMPACT_ATTRIBUTION, height: COMPACT_ATTRIBUTION },
    ];
  }

  return [
    { ...TOP_CONTROLS, left: area.right + TOP_CONTROLS.left },
    {
      left: area.right - ATTRIBUTION_WIDTH,
      top: area.bottom - ATTRIBUTION_HEIGHT,
      width: ATTRIBUTION_WIDTH,
      height: ATTRIBUTION_HEIGHT,
    },
    bottomControls,
  ];
}

// The room for an airport: clear of the panel, of the card above it and of the controls, which stand beside it, or on a
// phone, where only the projection switch is left of them, below it.
function frameRoom(map: MapLibreMap, card: HTMLDivElement | null): FrameRoom {
  const container = map.getContainer();
  const { left = 0, right = 0, top = 0, bottom = 0 } = map.getPadding();
  const desktop = window.matchMedia(SHELL_BARS_QUERY).matches;
  const covered = desktop ? CARD_TOP + (card?.offsetHeight ?? 0) + CARD_GAP : cardBottom(card, container);

  return {
    width: container.clientWidth - left - right,
    height: container.clientHeight - top - bottom,
    top: covered + FRAME_MARGIN,
    bottom: desktop ? FRAME_MARGIN : CONTROLS_BOTTOM + PROJECTION_SWITCH_HEIGHT + FRAME_MARGIN / 2,
    left: FRAME_MARGIN,
    right: desktop ? CONTROLS_WIDTH + FRAME_MARGIN : FRAME_MARGIN,
  };
}

function isChartControl(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest(CHART_CONTROLS) !== null;
}

export function LiveMapCanvas(props: Props) {
  const {
    flights,
    airports,
    selected,
    selectedTrack,
    selectedAirport,
    labelled,
    projection,
    insets,
    focus,
    airportCard,
    airportOverlay,
    charted,
    airportFrame: framed,
    onProjectionChange,
  } = props;
  const basemaps = use(loadBasemapStyles()) ?? OFFLINE_BASEMAP_STYLES;
  const { computedMode } = useThemeMode();
  const theme = themeOf(computedMode);
  const containerRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<MapLibreMap | null>(null);
  const [chartHost, setChartHost] = useState<HTMLDivElement | null>(null);
  const [openingZoom, setOpeningZoom] = useState<number | null>(null);
  const latest = useRef(props);
  const styled = useRef({ theme, projection, basemap: basemaps[theme] });
  const labelElements = useRef(new Map<string, HTMLDivElement>());
  const labelMarkers = useRef(new Map<string, Marker>());
  const userMoved = useRef(false);
  const fitted = useRef(false);

  const chartedId = charted?.airport.id ?? null;

  useLayoutEffect(() => {
    latest.current = props;
  });

  const layoutLabels = useRef(() => {});
  const positionCard = useRef(() => {});
  const aimedFocus = useRef<AimedFocus | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (container === null) {
      return;
    }

    const opening = styled.current;
    const instance = new MapLibreMap({
      container,
      style: liveMapStyle(opening.basemap, opening.projection),
      center: OPENING_CENTER,
      zoom: OPENING_ZOOM,
      maxZoom: MAX_ZOOM,
      attributionControl: false,
      dragRotate: false,
      pitchWithRotate: false,
    });
    instance.touchZoomRotate.disableRotation();
    instance.keyboard.disableRotation();
    instance.scrollZoom.setWheelZoomRate(WHEEL_ZOOM_RATE);
    instance.scrollZoom.setZoomRate(TRACKPAD_ZOOM_RATE);

    // Over the map's canvas and under the flights' labels, which MapLibre adds after it.
    const host = document.createElement("div");
    host.className = "live-airport-chart airport-chart";
    instance.getCanvas().after(host);
    setChartHost(host);

    const install = () => {
      const {
        flights: shown,
        airports: points,
        selected: chosen,
        selectedTrack: chosenTrack,
        selectedAirport: chosenAirport,
        airportOverlay: overlay,
        charted: drawn,
      } = latest.current;
      const style = styled.current;
      const withText = hasTextGlyphs(style.basemap as GlobeStyle);

      instance.setMinZoom(minimumGlobeZoom(container.clientHeight));
      addAircraftImage(instance);

      if (instance.getSource(AIRCRAFT_SOURCE) === undefined) {
        instance.addSource(AIRCRAFT_SOURCE, { type: "geojson", data: aircraftCollection(shown) });
        instance.addSource(SELECTED_AIRCRAFT_SOURCE, { type: "geojson", data: selectedAircraftCollection(chosen) });
        instance.addSource(AIRPORT_SOURCE, {
          type: "geojson",
          data: airportCollection(points, drawn?.airport.id ?? null),
          cluster: true,
          clusterRadius: AIRPORT_CLUSTER_RADIUS,
          clusterMaxZoom: AIRPORT_CLUSTER_MAX_ZOOM,
        });
        instance.addSource(SELECTED_AIRPORT_SOURCE, {
          type: "geojson",
          data: selectedAirportCollection(chosenAirport, drawn?.airport.id ?? null),
        });
        instance.addSource(SELECTED_TRACK_SOURCE, { type: "geojson", data: selectedTrackCollection(chosenTrack) });
        for (const [id, source] of Object.entries(overlay)) {
          instance.addSource(id, source);
        }
      }

      for (const layer of [...liveAirportLayers(style.theme), ...liveMapLayers(style.theme, withText)]) {
        if (instance.getLayer(layer.id) === undefined) {
          instance.addLayer(layer);
        }
      }
    };

    const report = (cause: LiveViewCause) => {
      const { flights: shown, airports: points, insets: free, onViewChange } = latest.current;
      onViewChange({ view: viewOf(instance, shown, points, free), ...cameraOf(instance), cause });
    };

    layoutLabels.current = () => {
      const { labelled: named, selected: chosen, airports: points, charted: drawn, insets: free } = latest.current;
      const area = freeArea(instance, free);
      const zoom = instance.getZoom();
      const selectedId = chosen?.id ?? null;
      const ordered = chosen === null ? named : [chosen, ...named.filter((flight) => flight.id !== chosen.id)];
      const candidates: LabelCandidate[] = [];
      const obstacles: ScreenBox[] = controlBoxes(area, window.matchMedia(SHELL_BARS_QUERY).matches);

      for (const flight of ordered) {
        const { latitude, longitude } = flight.position;
        if (!isDrawn(flight, zoom, selectedId) || !isShown(instance, area, latitude, longitude)) continue;

        const point = screenPoint(instance, latitude, longitude);
        const hasFin = operatorFinUrl(flight.operator.icaoCode) !== undefined;
        candidates.push({
          id: flight.id,
          x: point.x,
          y: point.y,
          width: labelWidth(flight, hasFin),
          height: LABEL_HEIGHT,
        });
      }

      if (zoom > AIRPORT_CLUSTER_MAX_ZOOM) {
        for (const airport of points) {
          if (airport.id === drawn?.airport.id) continue;
          const { latitude, longitude } = airport.location;
          if (!isShown(instance, area, latitude, longitude)) continue;
          const point = screenPoint(instance, latitude, longitude);
          obstacles.push(pointBox(point.x, point.y));
        }
      }

      const inner = { left: area.left + EDGE, top: EDGE, width: area.width - 2 * EDGE, height: area.height - 2 * EDGE };
      const placed = new Map(placeLabels(candidates, obstacles, inner).map((label) => [label.id, label]));

      for (const [id, marker] of labelMarkers.current) {
        const label = placed.get(id);
        const element = labelElements.current.get(id);
        if (element === undefined) continue;

        if (label === undefined) {
          element.style.display = "none";
        } else {
          marker.setOffset([label.offsetX, label.offsetY]);
          element.style.display = "";
        }
      }
    };

    positionCard.current = () => {
      const card = cardRef.current;
      const { selectedAirport: chosenAirport, airportAnchor, charted: drawn, insets: free } = latest.current;
      if (card === null || chosenAirport === null) return;

      if (!window.matchMedia(SHELL_BARS_QUERY).matches) {
        card.style.transform = "";
        card.style.opacity = "";
        card.style.pointerEvents = "";
        card.inert = false;
        return;
      }

      const area = freeArea(instance, free);
      // Above the airport's northern edge once it was asked for, so the card leaves the airfield clear. While its map is
      // drawn the card stays, at the edge of the view when that edge is out of it.
      const isCharted = airportAnchor !== null && drawn?.airport.id === chosenAirport.id;
      const { latitude, longitude } =
        airportAnchor !== null &&
        (isCharted || isShown(instance, area, airportAnchor.latitude, airportAnchor.longitude))
          ? airportAnchor
          : chosenAirport.location;

      if (!isCharted && !isShown(instance, area, latitude, longitude)) {
        card.style.opacity = "0";
        card.style.pointerEvents = "none";
        card.inert = true;
        return;
      }

      const point = screenPoint(instance, latitude, longitude);
      const width = card.offsetWidth;
      const height = card.offsetHeight;
      const x = Math.min(Math.max(point.x - width / 2, area.left + EDGE), area.right - width - EDGE);
      const top = x + width > area.right + TOP_CONTROLS.left ? CARD_TOP_UNDER_CONTROLS : CARD_TOP;
      const above = point.y - height - CARD_GAP;
      const y = Math.min(above >= top || isCharted ? above : point.y + CARD_GAP, area.bottom - height - EDGE);

      card.style.transform = `translate(${Math.round(x)}px, ${Math.round(Math.max(y, top))}px)`;
      card.style.opacity = "";
      card.style.pointerEvents = "";
      card.inert = false;
    };

    let hovering = 0;
    const featuresNear = (x: number, y: number): MapGeoJSONFeature[] => {
      const layers = CLICKABLE_LAYERS.filter((id) => instance.getLayer(id) !== undefined);
      if (layers.length === 0) return [];

      const features = instance.queryRenderedFeatures(
        [
          [x - HIT_RADIUS, y - HIT_RADIUS],
          [x + HIT_RADIUS, y + HIT_RADIUS],
        ],
        { layers },
      );

      const distance = (feature: MapGeoJSONFeature) => {
        if (feature.geometry.type !== "Point") return Number.POSITIVE_INFINITY;
        const point = instance.project(feature.geometry.coordinates as [number, number]);

        return Math.round(Math.hypot(point.x - x, point.y - y));
      };
      const rank = (feature: MapGeoJSONFeature) => CLICKABLE_LAYERS.indexOf(feature.layer.id);

      return features.sort((a, b) => distance(a) - distance(b) || rank(a) - rank(b));
    };
    const isOnLabel = (target: EventTarget | null) =>
      target instanceof Node && [...labelElements.current.values()].some((element) => element.contains(target));

    instance.on("style.load", () => {
      install();
      setMap(instance);
    });
    instance.on("styleimagemissing", (event) => {
      if (event.id === AIRCRAFT_IMAGE) addAircraftImage(instance);
    });
    instance.on("dragstart", () => {
      userMoved.current = true;
    });
    instance.on("zoomstart", (event) => {
      if (event.originalEvent !== undefined) userMoved.current = true;
    });
    instance.on("move", () => positionCard.current());
    instance.on("moveend", () => {
      report(LiveViewCause.Move);
      layoutLabels.current();
    });
    instance.on("resize", () => {
      instance.setMinZoom(minimumGlobeZoom(container.clientHeight));
    });
    instance.on("mousemove", (event) => {
      window.cancelAnimationFrame(hovering);
      hovering = window.requestAnimationFrame(() => {
        const clickable = featuresNear(event.point.x, event.point.y).length > 0;
        const cursor = clickable ? "pointer" : "";
        instance.getCanvas().style.cursor = cursor;
        host.style.cursor = cursor;
      });
    });
    instance.on("click", (event) => {
      const { target } = event.originalEvent;
      if (isOnLabel(target) || isChartControl(target)) return;

      const [feature] = featuresNear(event.point.x, event.point.y);
      const { charted: drawn, onSelectFlight, onSelectAirport, onChartClick, onEmptyClick } = latest.current;

      if (feature === undefined) {
        if (drawn !== null && target instanceof Node && host.contains(target)) onChartClick(drawn.airport.icaoCode);
        else onEmptyClick();
        return;
      }

      if (feature.layer.id === AIRPORT_CLUSTER_LAYER && feature.geometry.type === "Point") {
        const center = feature.geometry.coordinates as [number, number];
        const clusterId = Number(feature.properties.cluster_id);
        void geoJsonSource(instance, AIRPORT_SOURCE)
          ?.getClusterExpansionZoom(clusterId)
          .then((zoom) => instance.easeTo({ center, zoom: zoom + 0.5 }));
        return;
      }

      if (feature.layer.id === AIRPORT_POINT_LAYER) {
        onSelectAirport(String(feature.properties.icao));
        return;
      }

      onSelectFlight(String(feature.properties.id));
    });

    const markers = labelMarkers.current;

    return () => {
      window.cancelAnimationFrame(hovering);
      for (const marker of markers.values()) marker.remove();
      markers.clear();
      setMap(null);
      setChartHost(null);
      instance.remove();
    };
  }, []);

  useEffect(() => {
    if (map === null) return;

    const basemap = basemaps[theme];
    if (styled.current.theme === theme && styled.current.basemap === basemap) return;

    styled.current = { ...styled.current, theme, basemap };
    map.setStyle(liveMapStyle(basemap, styled.current.projection), { diff: false });
  }, [map, theme, basemaps]);

  useEffect(() => {
    if (map === null || styled.current.projection === projection) return;

    styled.current = { ...styled.current, projection };
    map.setProjection({ type: projection });
  }, [map, projection]);

  useEffect(() => {
    if (map === null) return;

    map.setPadding({ left: insets.left, bottom: insets.bottom, top: 0, right: 0 });
  }, [map, insets.left, insets.bottom]);

  useEffect(() => {
    if (map === null) return;

    geoJsonSource(map, AIRCRAFT_SOURCE)?.setData(aircraftCollection(flights));

    if (!fitted.current && flights.length > 0) {
      fitted.current = true;
      if (!userMoved.current) {
        const container = map.getContainer();
        const camera = globeCamera(
          flights.map((flight) => [flight.position.latitude, flight.position.longitude]),
          {
            width: container.clientWidth,
            height: container.clientHeight,
            insets: { top: 0, bottom: insets.bottom, left: insets.left },
            margin: FIT_MARGIN,
          },
        );
        map.jumpTo({ center: camera.center, zoom: Math.min(camera.zoom, FIT_MOST_ZOOM) });
        return;
      }
    }

    const { airports: points, insets: free, onViewChange } = latest.current;
    onViewChange({ view: viewOf(map, flights, points, free), ...cameraOf(map), cause: LiveViewCause.Data });
    layoutLabels.current();
  }, [map, flights, insets.left, insets.bottom]);

  useEffect(() => {
    if (map === null) return;

    geoJsonSource(map, SELECTED_AIRCRAFT_SOURCE)?.setData(selectedAircraftCollection(selected));
    layoutLabels.current();
  }, [map, selected]);

  useEffect(() => {
    if (map === null) return;

    geoJsonSource(map, AIRPORT_SOURCE)?.setData(airportCollection(airports, chartedId));
    layoutLabels.current();
  }, [map, airports, chartedId]);

  useEffect(() => {
    if (map === null) return;

    const { flights: shown, insets: free, onViewChange } = latest.current;
    onViewChange({ view: viewOf(map, shown, airports, free), ...cameraOf(map), cause: LiveViewCause.Data });
  }, [map, airports]);

  useEffect(() => {
    if (map === null) return;

    geoJsonSource(map, SELECTED_AIRPORT_SOURCE)?.setData(selectedAirportCollection(selectedAirport, chartedId));
  }, [map, selectedAirport, chartedId]);

  useEffect(() => {
    if (map === null) return;

    geoJsonSource(map, SELECTED_TRACK_SOURCE)?.setData(selectedTrackCollection(selectedTrack));
  }, [map, selectedTrack]);

  useEffect(() => {
    if (map === null) return;

    for (const [id, source] of Object.entries(airportOverlay)) {
      if (typeof source.data !== "string") geoJsonSource(map, id)?.setData(source.data);
    }
  }, [map, airportOverlay]);

  useEffect(() => {
    if (map === null || framed === null) return;

    const frame = airportFrame(framed.bounds, frameRoom(map, cardRef.current), FRAME_MOST_ZOOM);
    if (frame === null) return;

    const { center, zoom } = frame;
    map.flyTo({ center: [center.longitude, center.latitude], zoom, duration: PAN_MS * 2 });
  }, [map, framed]);

  const chartedBounds = charted?.bounds ?? null;
  useLayoutEffect(() => {
    if (map === null || chartedBounds === null) return;

    const frame = airportFrame(chartedBounds, frameRoom(map, cardRef.current), FRAME_MOST_ZOOM);
    setOpeningZoom(frame?.zoom ?? map.getZoom());
  }, [map, chartedBounds]);

  useLayoutEffect(() => {
    positionCard.current();
  });

  useEffect(() => {
    if (map === null) return;

    const wanted = new Map(labelled.map((flight) => [flight.id, flight]));
    if (selected !== null) wanted.set(selected.id, selected);

    for (const [id, marker] of labelMarkers.current) {
      if (!wanted.has(id)) {
        marker.remove();
        labelMarkers.current.delete(id);
        labelElements.current.delete(id);
      }
    }

    for (const flight of wanted.values()) {
      const lngLat: [number, number] = [flight.position.longitude, flight.position.latitude];
      const known = labelMarkers.current.get(flight.id);

      if (known === undefined) {
        const element = labelElements.current.get(flight.id);
        if (element === undefined) continue;
        labelMarkers.current.set(flight.id, new Marker({ element, anchor: "top-left" }).setLngLat(lngLat).addTo(map));
      } else {
        known.setLngLat(lngLat);
      }
    }

    layoutLabels.current();
  }, [map, labelled, selected]);

  // A pick can fold the panel away or open it (on a phone), and the new padding stops the map's ease part-way
  // (setPadding is a jump): within the ease's time the pick is aimed again if it is out of view, and never after.
  useEffect(() => {
    if (map === null || focus === null) return;

    const again = aimedFocus.current?.key === focus.key;
    if (again && performance.now() > (aimedFocus.current?.until ?? 0)) return;
    aimedFocus.current = { key: focus.key, until: performance.now() + PAN_MS };

    const free = freeArea(map, insets);
    const top = window.matchMedia(SHELL_BARS_QUERY).matches ? 0 : cardBottom(cardRef.current, map.getContainer());
    const area = { ...free, top, height: Math.max(free.bottom - top, 0) };
    if (isShown(map, area, focus.latitude, focus.longitude)) return;

    map.easeTo({ center: [focus.longitude, focus.latitude], offset: [0, top / 2], duration: PAN_MS });
  }, [map, focus, insets]);

  const labelTargets =
    selected === null || labelled.some((flight) => flight.id === selected.id) ? labelled : [selected, ...labelled];

  return (
    <div className="absolute inset-0">
      <div
        ref={containerRef}
        className="h-full w-full bg-gray-100 dark:bg-gray-950 [&_.maplibregl-canvas:focus-visible]:outline-2 [&_.maplibregl-canvas:focus-visible]:-outline-offset-2 [&_.maplibregl-canvas:focus-visible]:outline-indigo-500"
      />
      {map !== null &&
        chartHost !== null &&
        charted !== null &&
        openingZoom !== null &&
        createPortal(
          <LiveAirportChart
            key={charted.airport.id}
            liveMap={map}
            charted={charted}
            openingZoom={openingZoom}
            flights={flights}
            selected={selected}
            track={selectedTrack}
          />,
          chartHost,
        )}
      {labelTargets.map((flight) => {
        let element = labelElements.current.get(flight.id);
        if (element === undefined) {
          element = document.createElement("div");
          element.style.display = "none";
          labelElements.current.set(flight.id, element);
        }

        return createPortal(
          <LiveFlightLabel
            flight={flight}
            selected={flight.id === selected?.id}
            onSelect={(flightId) => latest.current.onSelectFlight(flightId)}
          />,
          element,
          flight.id,
        );
      })}
      {selectedAirport !== null && (
        <div
          ref={cardRef}
          className="absolute inset-x-2 top-16 z-20 md:inset-x-auto md:top-0 md:left-0 md:w-72"
          style={{ opacity: 0 }}
        >
          {airportCard}
        </div>
      )}
      <div
        className="pointer-events-none absolute right-4 z-10 flex flex-col items-end gap-2"
        style={{ bottom: insets.bottom + CONTROLS_BOTTOM }}
      >
        <div className="pointer-events-auto rounded-lg border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900">
          <MapProjectionSwitch value={projection} onChange={onProjectionChange} globeFirst />
        </div>
        <div className="pointer-events-auto hidden flex-col overflow-hidden rounded-lg border border-gray-200 bg-white md:flex dark:border-gray-700 dark:bg-gray-900">
          <button
            type="button"
            aria-label="Zoom in"
            onClick={() => map?.zoomIn()}
            className="flex size-9 items-center justify-center text-gray-700 hover:bg-gray-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-500 dark:text-gray-200 dark:hover:bg-gray-800"
          >
            <LuPlus aria-hidden />
          </button>
          <span className="h-px bg-gray-200 dark:bg-gray-700" />
          <button
            type="button"
            aria-label="Zoom out"
            onClick={() => map?.zoomOut()}
            className="flex size-9 items-center justify-center text-gray-700 hover:bg-gray-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-500 dark:text-gray-200 dark:hover:bg-gray-800"
          >
            <LuMinus aria-hidden />
          </button>
        </div>
      </div>
      <MapAttribution className="z-10 hidden md:block" />
      <CompactMapAttribution className="top-1 right-1 z-10 md:hidden" />
    </div>
  );
}
