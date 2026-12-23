import L from "leaflet";
import { useMemo, useState } from "react";
import { Marker, useMap, useMapEvents } from "react-leaflet";
import { useViewBounds } from "~/features/flight/components/Map/Element/useViewBounds";
import { gatesWithRoom, type StandName } from "~/features/taxiway/model/calculation/standNames.calculation";
import { escapeHtml } from "~/shared/lib/escapeHtml";
import { metersPerPixel } from "~/shared/lib/mapScale";

type Props = {
  names: StandName[];
  activeId: string | null;
};

const ZOOM_THRESHOLD = 16;

function plateIcon(name: string, active: boolean) {
  return L.divIcon({
    html: `<span class="map-gate-plate${active ? " map-gate-plate--active" : ""}">${escapeHtml(name)}</span>`,
    className: "map-marker",
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

export function GateNames({ names, activeId }: Props) {
  const map = useMap();
  const view = useViewBounds();
  const [zoom, setZoom] = useState(map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
  const shown = useMemo(
    () =>
      (zoom < ZOOM_THRESHOLD && activeId === null) || names.length === 0
        ? []
        : gatesWithRoom(names, metersPerPixel(names[0].position[0], zoom), activeId).map((gate) => ({
            ...gate,
            icon: plateIcon(gate.name, gate.id === activeId),
          })),
    [names, zoom, activeId],
  );

  return (
    <>
      {shown
        .filter(({ position }) => view.contains(position))
        .map(({ id, position, icon }) => (
          <Marker key={id} position={position} icon={icon} interactive={false} keyboard={false} />
        ))}
    </>
  );
}
