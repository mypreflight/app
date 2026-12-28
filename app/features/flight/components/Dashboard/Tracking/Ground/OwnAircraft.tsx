import L from "leaflet";
import { useEffect, useRef, useState } from "react";
import ReactDOMServer from "react-dom/server";
import { useMap } from "react-leaflet";
import { TRAIL_PANE } from "~/features/airport-map/components/chartPanes";
import { AIRCRAFT_ICON_PX, AircraftIcon } from "~/features/flight/components/Map/Element/AircraftIcon";
import { calculateLastBearing } from "~/features/flight/model/calculation/smooth.calculation";
import type { FlightPathElement } from "~/features/flight/model/flight.model";
import { metersPerPixel } from "~/shared/lib/mapScale";
import { containerToFramePoint, frameSize } from "~/shared/lib/mapTurn";
import { prefersReducedMotion } from "~/shared/lib/reducedMotion";

const CLOSE_ZOOM = 16.4;

/** How near the map's edge a followed aircraft gets before the map moves with it, as a share of the map. */
const EDGE_SHARE = 0.28;

/** The chart fits the whole airport as soon as it has a size, so the first look at the aircraft waits for that. */
const AFTER_FIT_MS = 250;

/** A position comes every few seconds; the aircraft rolls to it instead of jumping. */
const ROLL_MS = 4500;

/** Over three times the painted centre line, so the way taxied shows at every zoom. */
const TRAIL_WIDTH_M = 3;
const MIN_TRAIL_PX = 5;

const ICON = L.divIcon({
  className: "own-aircraft",
  iconSize: [AIRCRAFT_ICON_PX, AIRCRAFT_ICON_PX],
  iconAnchor: [AIRCRAFT_ICON_PX / 2, AIRCRAFT_ICON_PX / 2],
  html: ReactDOMServer.renderToString(<AircraftIcon />),
});

type Props = {
  /** What the aircraft has taxied so far, its position now last. */
  path: FlightPathElement[];
  isFollowed: boolean;
  /** The pilot moved the map by hand. */
  onLetGo: () => void;
};

function trailWeight(map: L.Map): number {
  return Math.max(MIN_TRAIL_PX, TRAIL_WIDTH_M / metersPerPixel(map.getCenter().lat, map.getZoom()));
}

function isNearEdge(map: L.Map, position: L.LatLng): boolean {
  const { x: width, y: height } = frameSize(map);
  const { x, y } = containerToFramePoint(map, map.latLngToContainerPoint(position));

  return (
    x < width * EDGE_SHARE || x > width * (1 - EDGE_SHARE) || y < height * EDGE_SHARE || y > height * (1 - EDGE_SHARE)
  );
}

/** Moves its marker by hand: drawing the airport again for every step of the aircraft would stutter. */
export function OwnAircraft({ path, isFollowed, onLetGo }: Props) {
  const map = useMap();
  const marker = useRef<L.Marker | null>(null);
  const trail = useRef<L.Polyline | null>(null);
  const wasFollowed = useRef<boolean | null>(null);
  const [isFitted, setIsFitted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsFitted(true), AFTER_FIT_MS);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const pane = map.getPane(TRAIL_PANE.name) ?? map.createPane(TRAIL_PANE.name);
    pane.style.zIndex = String(TRAIL_PANE.zIndex);

    const line = L.polyline([], {
      pane: TRAIL_PANE.name,
      className: "own-aircraft-trail",
      weight: trailWeight(map),
      opacity: 0.9,
      interactive: false,
    }).addTo(map);
    trail.current = line;

    const keepWidth = () => line.setStyle({ weight: trailWeight(map) });
    map.on("zoomend", keepWidth);

    return () => {
      map.off("zoomend", keepWidth);
      marker.current?.remove();
      marker.current = null;
      line.remove();
    };
  }, [map]);

  useEffect(() => {
    map.on("dragstart", onLetGo);

    return () => {
      map.off("dragstart", onLetGo);
    };
  }, [map, onLetGo]);

  useEffect(() => {
    const points = path.map(({ latitude, longitude }) => L.latLng(latitude, longitude));
    const target = points.at(-1);
    if (target === undefined) return;

    const behind = points.slice(0, -1);
    const isFirst = marker.current === null;
    const aircraft =
      marker.current ?? L.marker(target, { icon: ICON, zIndexOffset: 10_000, interactive: false }).addTo(map);
    marker.current = aircraft;

    const bearing = path.at(-1)?.track ?? calculateLastBearing(points.map(({ lat, lng }) => [lat, lng]));
    const shape = aircraft.getElement()?.querySelector("svg");
    if (shape) shape.style.transform = `rotate(${bearing}deg)`;

    const from = aircraft.getLatLng();
    const startedAt = performance.now();
    const duration = isFirst || prefersReducedMotion() ? 0 : ROLL_MS;
    let frame = 0;
    const roll = () => {
      const share = duration === 0 ? 1 : Math.min(1, (performance.now() - startedAt) / duration);
      const at = L.latLng(from.lat + (target.lat - from.lat) * share, from.lng + (target.lng - from.lng) * share);
      aircraft.setLatLng(at);
      trail.current?.setLatLngs([...behind, at]);
      if (share < 1) frame = requestAnimationFrame(roll);
    };
    roll();

    return () => cancelAnimationFrame(frame);
  }, [map, path]);

  useEffect(() => {
    const latest = path.at(-1);
    if (!isFitted || latest === undefined) return;

    const target = L.latLng(latest.latitude, latest.longitude);
    if (isFollowed && wasFollowed.current !== true) {
      map.setView(target, CLOSE_ZOOM, { animate: wasFollowed.current !== null && !prefersReducedMotion() });
    } else if (isFollowed && isNearEdge(map, target)) {
      map.panTo(target, { animate: !prefersReducedMotion(), duration: 0.8 });
    }
    wasFollowed.current = isFollowed;
  }, [map, path, isFollowed, isFitted]);

  return null;
}
