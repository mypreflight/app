import type L from "leaflet";
import { useEffect, useRef } from "react";
import { useMap } from "react-leaflet";
import { prefersReducedMotion } from "~/shared/lib/reducedMotion";

type Props = {
  bounds: L.LatLngBounds;
  focus: L.LatLngTuple | null;
  focusZoom: number;
};

const PADDING: L.PointTuple = [32, 32];
const GLIDE_SECONDS = 0.9;

export function MapFrame({ bounds, focus, focusZoom }: Props) {
  const map = useMap();
  const isFramed = useRef(false);
  const [latitude, longitude] = focus ?? [null, null];

  useEffect(() => {
    const container = map.getContainer();
    const frame = () => {
      if (container.clientWidth === 0 || container.clientHeight === 0) {
        return;
      }
      const animate = isFramed.current && !prefersReducedMotion();
      observer.disconnect();
      map.invalidateSize({ animate: false });
      if (latitude !== null && longitude !== null) {
        map.flyTo([latitude, longitude], Math.max(focusZoom, isFramed.current ? map.getZoom() : 0), {
          animate,
          duration: GLIDE_SECONDS,
        });
      } else {
        map.fitBounds(bounds, { padding: PADDING, animate: false });
      }
      isFramed.current = true;
    };
    const observer = new ResizeObserver(frame);
    observer.observe(container);

    return () => observer.disconnect();
  }, [map, bounds, latitude, longitude, focusZoom]);

  return null;
}
