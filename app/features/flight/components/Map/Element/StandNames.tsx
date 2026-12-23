import L from "leaflet";
import { useMemo, useState } from "react";
import { Marker, useMap, useMapEvents } from "react-leaflet";
import { useViewBounds } from "~/features/flight/components/Map/Element/useViewBounds";
import {
  gatesWithRoom,
  type ReservedName,
  type StandName,
  standsWithRoom,
} from "~/features/taxiway/model/calculation/standNames.calculation";
import {
  type TerminalName,
  terminalNamesWithRoom,
} from "~/features/terminal/model/calculation/terminalNames.calculation";
import { escapeHtml } from "~/shared/lib/escapeHtml";
import { metersPerPixel } from "~/shared/lib/mapScale";

type Props = {
  names: StandName[];
  activeId: string | null;
  gates: StandName[];
  aprons: ReservedName[];
  terminals: TerminalName[];
};

const ZOOM_THRESHOLD = 16;

function nameIcon(name: string, active: boolean) {
  return L.divIcon({
    html: `<span class="map-stand-name${active ? " map-stand-name--active" : ""}">${escapeHtml(name)}</span>`,
    className: "map-marker",
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

export function StandNames({ names, gates, aprons, terminals, activeId }: Props) {
  const map = useMap();
  const view = useViewBounds();
  const [zoom, setZoom] = useState(map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
  const shown = useMemo(() => {
    if ((zoom < ZOOM_THRESHOLD && activeId === null) || names.length === 0) return [];
    const scale = metersPerPixel(names[0].position[0], zoom);
    const terminalPlaces = terminalNamesWithRoom(terminals, gatesWithRoom(gates, scale, null), names, scale).map(
      (terminal) => ({ ...terminal, alternatives: [] }),
    );
    return standsWithRoom(names, gates, aprons, terminalPlaces, scale, activeId).map((stand) => ({
      ...stand,
      icon: nameIcon(stand.name, stand.id === activeId),
    }));
  }, [names, gates, aprons, terminals, zoom, activeId]);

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
