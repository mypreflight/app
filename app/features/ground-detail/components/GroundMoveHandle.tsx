import L, { type LatLngTuple, type LeafletKeyboardEvent } from "leaflet";
import { useMemo, useState } from "react";
import { Marker, Tooltip } from "react-leaflet";
import { centreOf, shiftLines } from "~/features/ground-detail/model/calculation/groundGeometry.calculation";
import type { GroundPosition } from "~/features/ground-detail/model/groundDetail.model";
import { pointAtDistance } from "~/shared/lib/greatCircle";

type Props = {
  label: string;
  lines: GroundPosition[][];
  onMove: (lines: GroundPosition[][]) => void;
};

type Grip = {
  position: LatLngTuple;
  lines: GroundPosition[][];
};

const HANDLE_PX = 36;
const NUDGE_METRES = 1;
const LONG_NUDGE_METRES = 10;

const ARROW_BEARINGS: Record<string, number> = {
  ArrowUp: 0,
  ArrowRight: 90,
  ArrowDown: 180,
  ArrowLeft: 270,
};

const handleIcon = new L.DivIcon({
  html: `<span class="ground-handle"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2v20M2 12h20M15 19l-3 3-3-3M19 9l3 3-3 3M5 9l-3 3 3 3M9 5l3-3 3 3"/></svg></span>`,
  className: "map-marker",
  iconSize: [HANDLE_PX, HANDLE_PX],
  iconAnchor: [HANDLE_PX / 2, HANDLE_PX / 2],
});

export function GroundMoveHandle({ label, lines, onMove }: Props) {
  const [grip, setGrip] = useState<Grip | null>(null);
  const centre = useMemo(() => centreOf(lines), [lines]);

  const drag = (marker: L.Marker) => {
    if (grip !== null) {
      const { lat, lng } = marker.getLatLng();
      onMove(shiftLines(grip.lines, grip.position, [lat, lng]));
    }
  };

  const nudge = ({ originalEvent }: LeafletKeyboardEvent) => {
    const bearing = ARROW_BEARINGS[originalEvent.key];
    if (bearing === undefined) {
      return;
    }

    originalEvent.preventDefault();
    originalEvent.stopPropagation();
    const metres = originalEvent.shiftKey ? LONG_NUDGE_METRES : NUDGE_METRES;
    onMove(shiftLines(lines, centre, pointAtDistance(centre, bearing, metres)));
  };

  return (
    <Marker
      position={grip?.position ?? centre}
      icon={handleIcon}
      draggable={true}
      autoPan={true}
      title={`Move ${label}`}
      alt={`Move ${label}`}
      zIndexOffset={1000}
      eventHandlers={{
        dragstart: () => setGrip({ position: centre, lines }),
        drag: ({ target }) => drag(target),
        dragend: () => setGrip(null),
        keydown: nudge,
      }}
    >
      <Tooltip permanent={true} direction="top" offset={[0, -18]} className="ground-label">
        {label}
      </Tooltip>
    </Marker>
  );
}
