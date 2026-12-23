import L from "leaflet";
import { useMemo } from "react";
import { Marker } from "react-leaflet";
import type { AirportBuilding, ControlTower } from "~/features/airport/model/airportBuilding.model";
import { buildingNames } from "~/features/airport/model/calculation/airportNames.calculation";
import { AirportPaneLayer } from "~/features/flight/components/Map/Element/AirportPaneLayer";
import { AreaNames } from "~/features/flight/components/Map/Element/AreaNames";
import { BUILDING_NAMES_PANE, BUILDINGS_PANE } from "~/features/flight/components/Map/Element/airportPanes";
import { PrecisePolygon } from "~/features/flight/components/Map/Element/PrecisePolyline";

type Props = {
  buildings: AirportBuilding[];
  towers: ControlTower[];
};

const NAMES_FROM_ZOOM = 16;
const TOWER_ICON = L.divIcon({
  html: '<svg class="map-control-tower" viewBox="0 0 18 24" aria-hidden="true"><path d="M2 3h14l-3 7H5zM7 10h4l1 13H6z"/></svg>',
  className: "map-marker",
  iconSize: [0, 0],
  iconAnchor: [0, 0],
});

export function AirportBuildings({ buildings, towers }: Props) {
  const { main, other, names } = useMemo(
    () => ({
      main: buildings.filter(({ kind }) => kind !== "other").map(({ path }) => path),
      other: buildings.filter(({ kind }) => kind === "other").map(({ path }) => path),
      names: buildingNames(buildings),
    }),
    [buildings],
  );

  return (
    <>
      <AirportPaneLayer pane={BUILDINGS_PANE}>
        <PrecisePolygon positions={other} className="map-building map-building--other" interactive={false} weight={1} />
        <PrecisePolygon positions={main} className="map-building" interactive={false} weight={1} />
      </AirportPaneLayer>
      <AirportPaneLayer pane={BUILDING_NAMES_PANE}>
        <AreaNames names={names} className="map-building-name" fromZoom={NAMES_FROM_ZOOM} />
        {towers.map(({ id, position }) => (
          <Marker
            key={id}
            position={position}
            icon={TOWER_ICON}
            title="Control tower"
            interactive={false}
            keyboard={false}
          />
        ))}
      </AirportPaneLayer>
    </>
  );
}
