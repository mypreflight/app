import L from "leaflet";
import { useMemo } from "react";
import ReactDOMServer from "react-dom/server";
import { Marker } from "react-leaflet";
import { AirportDot } from "~/features/flight/components/Map/Element/AirportDot";
import type { MapAirport } from "~/features/flight/model/routeSearch.model";
import type { GlobeMarker } from "~/shared/ui/Globe/GlobeMap";

/** Above the route and its fixes, below the aircraft. */
const DOT_LAYER = 5;

function dotHtml(icaoCode: string, isOpen: boolean): string {
  return ReactDOMServer.renderToString(
    <AirportDot icaoCode={icaoCode} tone="etops" isOpen={isOpen} isClickable={true} />,
  );
}

/** Airports as dots on the globe, each opening its window. */
export function airportDots(
  airports: MapAirport[],
  openId: string | null,
  onToggle: (airportId: string | null) => void,
): GlobeMarker[] {
  return airports.map(({ id, icaoCode, location }) => ({
    id: `airport-dot-${id}`,
    position: [location.latitude, location.longitude],
    layer: DOT_LAYER,
    onClick: () => onToggle(id === openId ? null : id),
    html: dotHtml(icaoCode, id === openId),
  }));
}

type Props = {
  airports: MapAirport[];
  openId: string | null;
  onToggle: (airportId: string | null) => void;
};

/** The same dots on the flat map. */
export function AirportDots({ airports, openId, onToggle }: Props) {
  const icons = useMemo(
    () =>
      airports.map(
        ({ id, icaoCode }) =>
          new L.DivIcon({
            html: dotHtml(icaoCode, id === openId),
            className: "",
            iconSize: [0, 0],
            iconAnchor: [0, 0],
          }),
      ),
    [airports, openId],
  );

  return airports.map(({ id, icaoCode, location }, index) => (
    <Marker
      key={id}
      position={[location.latitude, location.longitude]}
      icon={icons[index]}
      title={icaoCode}
      eventHandlers={{ click: () => onToggle(id === openId ? null : id) }}
    />
  ));
}
