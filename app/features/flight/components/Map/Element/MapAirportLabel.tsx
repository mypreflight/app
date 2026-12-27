import L, { type LatLngTuple } from "leaflet";
import { useMemo } from "react";
import ReactDOMServer from "react-dom/server";
import { Marker } from "react-leaflet";
import type { AirportMarker } from "~/features/airport";
import { AirportDot, type AirportDotTone } from "~/features/flight/components/Map/Element/AirportDot";
import { shiftPoint, WORLD_COPIES } from "~/shared/lib/worldCopies";

type Props = {
  airport: Pick<AirportMarker, "icaoCode" | "location">;
  tone?: AirportDotTone;
  hasAircraft?: boolean;
  isOpen?: boolean;
  onClick?: () => void;
};

export function MapAirportLabel({ airport, tone = "flight", hasAircraft = false, isOpen = false, onClick }: Props) {
  const { icaoCode, location } = airport;
  const position: LatLngTuple = [location.latitude, location.longitude];
  const isClickable = onClick !== undefined;
  const icon = useMemo(
    () =>
      new L.DivIcon({
        html: ReactDOMServer.renderToString(
          <AirportDot
            icaoCode={icaoCode}
            tone={tone}
            hasAircraft={hasAircraft}
            isOpen={isOpen}
            isClickable={isClickable}
          />,
        ),
        className: "map-marker",
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      }),
    [icaoCode, tone, hasAircraft, isOpen, isClickable],
  );

  return (
    <>
      {WORLD_COPIES.map((offset) => (
        <Marker
          // Leaflet reads whether a marker takes a click only when it makes one.
          key={`${offset}-${isClickable}`}
          position={shiftPoint(position, offset)}
          icon={icon}
          interactive={isClickable}
          title={isClickable ? icaoCode : undefined}
          eventHandlers={onClick === undefined ? undefined : { click: onClick }}
          zIndexOffset={tone === "diversion" ? 1100 : 1000}
        />
      ))}
    </>
  );
}
