import L from "leaflet";
import type { Map as MapLibreMap } from "maplibre-gl";
import { useLayoutEffect } from "react";
import { useMap } from "react-leaflet";
import { useDrawWhileDragging } from "~/features/flight/hooks/useDrawWhileDragging";
import { toLeafletZoom } from "~/shared/lib/mapCameraView";
import type { Coordinates } from "~/shared/models/coordinates";

type Props = {
  liveMap: MapLibreMap;
  anchor: Coordinates;
};

type FollowingMap = L.Map & {
  _moveStart: (zoomChanged: boolean, noMoveStart: boolean) => void;
  _move: (center: L.LatLng, zoom: number) => void;
  _moveEnd: (zoomChanged: boolean) => void;
  _rawPanBy: (offset: L.Point) => void;
};

const REDRAW_AFTER_LEVELS = 1.2;
const SAME_ZOOM = 1e-6;

// Holds the airport's map to the live map's camera. The two are matched where the airport is rather than at their
// centres, so the airport sits right on the globe too, and with the panel's padding. While the zoom changes the drawing
// is only scaled, and drawn again once the camera rests, as on every other airport map.
export function ChartCamera({ liveMap, anchor }: Props) {
  const map = useMap() as FollowingMap;
  useDrawWhileDragging();

  useLayoutEffect(() => {
    const position = L.latLng(anchor.latitude, anchor.longitude);
    let drawnZoom: number | null = null;

    const wantedPoint = () => {
      const { x, y } = liveMap.project([anchor.longitude, anchor.latitude]);
      return L.point(x, y);
    };
    const centerAt = (zoom: number) =>
      map.unproject(map.project(position, zoom).subtract(wantedPoint()).add(map.getSize().divideBy(2)), zoom);
    const rest = () => {
      if (drawnZoom === null) return;
      drawnZoom = null;
      map._moveEnd(true);
    };
    const place = () => {
      const zoom = toLeafletZoom(liveMap.getZoom());
      map.setView(centerAt(zoom), zoom, { animate: false });
    };
    const follow = () => {
      const zoom = toLeafletZoom(liveMap.getZoom());

      if (Math.abs(zoom - map.getZoom()) > SAME_ZOOM) {
        if (drawnZoom !== null && Math.abs(zoom - drawnZoom) > REDRAW_AFTER_LEVELS) rest();
        if (drawnZoom === null) {
          drawnZoom = map.getZoom();
          map._moveStart(true, false);
        }
        map._move(centerAt(zoom), zoom);
        return;
      }

      const drawnAt = map
        .project(position)
        .subtract(map.getPixelOrigin())
        .add(L.DomUtil.getPosition(map.getPane("mapPane") as HTMLElement));
      const offset = drawnAt.subtract(wantedPoint()).round();
      if (offset.x === 0 && offset.y === 0) return;
      map._rawPanBy(offset);
      map.fire("move");
    };
    const settle = () => {
      follow();
      if (drawnZoom === null) map.fire("moveend");
      else rest();
    };
    const resize = () => {
      map.invalidateSize({ pan: false });
      place();
    };

    place();
    liveMap.on("move", follow);
    liveMap.on("moveend", settle);
    liveMap.on("resize", resize);

    return () => {
      liveMap.off("move", follow);
      liveMap.off("moveend", settle);
      liveMap.off("resize", resize);
    };
  }, [map, liveMap, anchor.latitude, anchor.longitude]);

  return null;
}
