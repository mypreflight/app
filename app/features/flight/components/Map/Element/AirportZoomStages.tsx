import { useLayoutEffect } from "react";
import { useMap, useMapEvents } from "react-leaflet";

type Fade = {
  property: string;
  from: number;
  to: number;
};

const FADES: Fade[] = [
  { property: "--chart-airport-name-shown", from: 9, to: 9.4 },
  { property: "--chart-outline-shown", from: 11.3, to: 11.8 },
  { property: "--chart-structure-shown", from: 12.2, to: 13 },
];

export function AirportZoomStages() {
  const map = useMap();
  const apply = () => {
    const { style } = map.getContainer();
    for (const { property, from, to } of FADES) {
      const shown = Math.min(1, Math.max(0, (map.getZoom() - from) / (to - from))).toFixed(2);
      if (style.getPropertyValue(property) !== shown) style.setProperty(property, shown);
    }
  };
  useMapEvents({ zoom: apply, zoomend: apply });
  useLayoutEffect(apply);
  return null;
}
