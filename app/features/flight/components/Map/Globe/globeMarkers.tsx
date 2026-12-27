import ReactDOMServer from "react-dom/server";
import type { Airport } from "~/features/airport";
import { AircraftIcon } from "~/features/flight/components/Map/Element/AircraftIcon";
import { AirportDot, type AirportDotTone } from "~/features/flight/components/Map/Element/AirportDot";
import { calculateLastBearing } from "~/features/flight/model/calculation/smooth.calculation";
import type { FlightPathElement } from "~/features/flight/model/flight.model";
import type { Position } from "~/shared/models/geo";
import type { GlobeMarker } from "~/shared/ui/Globe/GlobeMap";

export function airportGlobeMarkers(
  { id, icaoCode, location }: Pick<Airport, "id" | "icaoCode" | "location">,
  tone: AirportDotTone = "flight",
  hasAircraft = false,
  isOpen = false,
  onClick?: () => void,
): GlobeMarker[] {
  return [
    {
      id: `airport-${tone}-${id}`,
      position: [location.latitude, location.longitude],
      html: ReactDOMServer.renderToString(
        <AirportDot
          icaoCode={icaoCode}
          tone={tone}
          hasAircraft={hasAircraft}
          isOpen={isOpen}
          isClickable={onClick !== undefined}
        />,
      ),
      layer: 3,
      onClick,
    },
  ];
}

export function aircraftGlobeMarker(path: FlightPathElement[]): GlobeMarker | null {
  const lastPoint = path.at(-1);

  if (lastPoint === undefined) {
    return null;
  }

  const positions = path.map((point): Position => [point.latitude, point.longitude]);

  return {
    id: "aircraft",
    position: [lastPoint.latitude, lastPoint.longitude],
    html: ReactDOMServer.renderToString(
      <div className="absolute -translate-x-1/2 -translate-y-1/2">
        <AircraftIcon />
      </div>,
    ),
    heading: lastPoint.track ?? calculateLastBearing(positions),
    layer: 10,
  };
}

export function aircraftLabelGlobeMarker(path: FlightPathElement[], labelHtml: string): GlobeMarker | null {
  const lastPoint = path.at(-1);

  if (lastPoint === undefined) {
    return null;
  }

  return {
    id: "aircraft-label",
    position: [lastPoint.latitude, lastPoint.longitude],
    html: `<div class="map-aircraft-label map-aircraft-label--globe">${labelHtml}</div>`,
    layer: 10,
  };
}
