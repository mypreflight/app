import L from "leaflet";
import { Marker } from "react-leaflet";
import type { ParkingPosition } from "~/features/parking-position";
import { standName } from "~/features/parking-position/model/mapper/standName.mapper";
import { escapeHtml } from "~/shared/lib/escapeHtml";

type Props = {
  parkingPositions: ParkingPosition[];
  assignedParkingPositionId?: string | null;
  onSelect?: (parkingPosition: ParkingPosition) => void;
};

function parkingIcon(name: string, assigned: boolean, muted: boolean, pickable: boolean) {
  const standClass = [
    "map-parking",
    pickable ? "map-parking--pickable" : null,
    assigned ? "map-parking--assigned" : null,
    muted ? "map-parking--muted" : null,
  ]
    .filter((part) => part !== null)
    .join(" ");
  return new L.DivIcon({
    html: `<span class="${standClass}"><span class="map-parking__label">${escapeHtml(name)}</span></span>`,
    className: "map-marker",
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

export function ParkingPositionMarkers({ parkingPositions, assignedParkingPositionId, onSelect }: Props) {
  return (
    <>
      {parkingPositions.map((parkingPosition) => {
        if (!parkingPosition.coordinates) return null;
        const assigned = Boolean(assignedParkingPositionId) && parkingPosition.id === assignedParkingPositionId;
        const muted = Boolean(assignedParkingPositionId) && !assigned;
        return (
          <Marker
            key={parkingPosition.id}
            position={[parkingPosition.coordinates.latitude, parkingPosition.coordinates.longitude]}
            icon={parkingIcon(standName(parkingPosition.name), assigned, muted, onSelect !== undefined)}
            title={onSelect === undefined ? undefined : `Stand ${standName(parkingPosition.name)}`}
            keyboard={onSelect !== undefined}
            eventHandlers={onSelect === undefined ? undefined : { click: () => onSelect(parkingPosition) }}
          />
        );
      })}
    </>
  );
}
