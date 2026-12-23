import L from "leaflet";
import { useMemo } from "react";
import { Marker } from "react-leaflet";
import type { AtisEnd } from "~/features/airport/model/atis.model";
import type { ParkingPosition } from "~/features/parking-position";
import { standName } from "~/features/parking-position/model/mapper/standName.mapper";
import { escapeHtml } from "~/shared/lib/escapeHtml";

type Props = {
  stand: ParkingPosition;
  end: AtisEnd;
  onSelect?: () => void;
};

export function YourStandMarker({ stand, end, onSelect }: Props) {
  const name = standName(stand.name);
  const icon = useMemo(
    () =>
      L.divIcon({
        className: "map-marker",
        iconSize: [0, 0],
        iconAnchor: [0, 0],
        html: `<span class="map-your-stand"><span class="map-your-stand__flag"><b>${escapeHtml(name)}</b><small>${end === "arrival" ? "ARR" : "DEP"}</small></span><span class="map-your-stand__dot"></span></span>`,
      }),
    [name, end],
  );

  if (stand.coordinates === null) {
    return null;
  }

  return (
    <Marker
      position={[stand.coordinates.latitude, stand.coordinates.longitude]}
      icon={icon}
      title={`Your ${end} stand ${name}`}
      zIndexOffset={1000}
      eventHandlers={onSelect && { click: onSelect }}
    />
  );
}
