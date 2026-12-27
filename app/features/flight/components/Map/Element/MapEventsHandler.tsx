import { type FitBoundsOptions, type LatLngBounds, latLngBounds, point } from "leaflet";
import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { useMap } from "react-leaflet";
import { type MapSettings, useMapSettings } from "~/app-state/useMapSettings";
import { useMapWheelZoom } from "~/features/flight/hooks/useMapWheelZoom";
import type { FlightPathElement } from "~/features/flight/model/flight.model";
import { prefersReducedMotion } from "~/shared/lib/reducedMotion";
import type { Position } from "~/shared/models/geo";

type MapEventsHandlerProps = {
  bounds: LatLngBounds;
  aircraftPosition?: FlightPathElement;
  departurePosition: Position;
  destinationPosition: Position;
  options?: FitBoundsOptions;
  topInset?: number;
  initialZoom?: number | null;
  redraw?: "every-frame" | "on-rest";
};

type CenterTarget = MapSettings["centerOn"] | null;

export const AIRPORT_ZOOM = 13;

/** Just after takeoff the map still shows the airport with the land around it. */
export const FLOWN_CLOSEST_ZOOM = 11.5;

const PAN_KEYS = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);
const ZOOM_KEYS = new Set(["+", "-", "=", "_"]);

export function MapEventsHandler({
  bounds,
  aircraftPosition,
  departurePosition,
  destinationPosition,
  options,
  topInset = 0,
  initialZoom = null,
  redraw = "every-frame",
}: MapEventsHandlerProps) {
  const map = useMap();
  const { mapSettings, stopFollowing } = useMapSettings();
  const lastTarget = useRef<CenterTarget | undefined>(undefined);
  const chosenZoom = useRef<number | null>(initialZoom);
  const latest = useRef({ stopFollowing, topInset, autoCenter: mapSettings.autoCenter });

  useLayoutEffect(() => {
    latest.current = { stopFollowing, topInset, autoCenter: mapSettings.autoCenter };
  }, [stopFollowing, topInset, mapSettings.autoCenter]);

  const resetView = useCallback(
    (animate: boolean) => {
      if (!mapSettings.autoCenter) return;

      const motion = { ...options, animate: animate && !prefersReducedMotion() };
      const inset = Math.min(topInset, map.getSize().y / 2);
      const flyBelowInset = (position: Position, zoom: number) => {
        map.flyTo(map.unproject(map.project(position, zoom).subtract([0, inset / 2]), zoom), zoom, motion);
      };

      if (mapSettings.centerOn === "aircraft" && aircraftPosition) {
        flyBelowInset([aircraftPosition.latitude, aircraftPosition.longitude], map.getZoom());
      } else if (mapSettings.centerOn === "route" || mapSettings.centerOn === "flown") {
        const isFlown = mapSettings.centerOn === "flown" && aircraftPosition !== undefined;
        const framed = isFlown
          ? latLngBounds([departurePosition, [aircraftPosition.latitude, aircraftPosition.longitude]])
          : bounds;
        if (chosenZoom.current === null) {
          map.flyToBounds(framed, {
            ...motion,
            maxZoom: isFlown ? FLOWN_CLOSEST_ZOOM : options?.maxZoom,
            paddingTopLeft: point(options?.paddingTopLeft ?? options?.padding ?? [0, 0]).add([0, inset]),
          });
        } else {
          flyBelowInset(framed.getCenter(), chosenZoom.current);
        }
      } else if (mapSettings.centerOn === "departure") {
        flyBelowInset(departurePosition, chosenZoom.current ?? AIRPORT_ZOOM);
      } else if (mapSettings.centerOn === "destination") {
        flyBelowInset(destinationPosition, chosenZoom.current ?? AIRPORT_ZOOM);
      }
    },
    [aircraftPosition, mapSettings, bounds, departurePosition, destinationPosition, map, options, topInset],
  );

  useEffect(() => {
    const target: CenterTarget = mapSettings.autoCenter ? mapSettings.centerOn : null;
    const previous = lastTarget.current;
    lastTarget.current = target;

    if (previous !== undefined && previous !== target) {
      chosenZoom.current = null;
    }

    const isFirstView = previous === undefined;
    const followsAircraft = previous === target && (target === "aircraft" || target === "flown");
    resetView(!isFirstView && (previous !== target || followsAircraft));
  }, [resetView, mapSettings.autoCenter, mapSettings.centerOn]);

  useEffect(() => {
    const container = map.getContainer();

    const letGo = () => latest.current.stopFollowing();
    let zoomedByUser = false;
    const markUserZoom = () => {
      zoomedByUser = true;
    };
    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length > 1) markUserZoom();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (PAN_KEYS.has(event.key)) letGo();
      if (ZOOM_KEYS.has(event.key)) markUserZoom();
    };
    const rememberUserZoom = () => {
      if (!zoomedByUser) return;
      zoomedByUser = false;
      chosenZoom.current = map.getZoom();
    };

    map.on("dragstart", letGo);
    map.on("zoomend", rememberUserZoom);
    container.addEventListener("keydown", onKeyDown);
    container.addEventListener("dblclick", markUserZoom);
    container.addEventListener("touchstart", onTouchStart, { passive: true });

    return () => {
      map.off("dragstart", letGo);
      map.off("zoomend", rememberUserZoom);
      container.removeEventListener("keydown", onKeyDown);
      container.removeEventListener("dblclick", markUserZoom);
      container.removeEventListener("touchstart", onTouchStart);
    };
  }, [map]);

  useMapWheelZoom(map, {
    redraw,
    around: () => {
      if (!latest.current.autoCenter) return null;

      const size = map.getSize();
      const inset = Math.min(latest.current.topInset, size.y / 2);
      return point(size.x / 2, inset + (size.y - inset) / 2);
    },
    onZoom: (zoom) => {
      if (latest.current.autoCenter) chosenZoom.current = zoom;
    },
  });

  return null;
}
