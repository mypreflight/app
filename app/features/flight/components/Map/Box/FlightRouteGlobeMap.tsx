import type { Diversion } from "~/features/diversion";
import { FlightGlobeMap } from "~/features/flight/components/Map/Box/FlightGlobeMap";
import type { Flight, FlightPathElement } from "~/features/flight/model/flight.model";
import { usePlannedRoute } from "~/features/route/hooks/useRouteBriefing";
import type { GlobeInsets } from "~/shared/lib/globeCamera";
import type { MapCameraView } from "~/shared/lib/mapCameraView";
import type { MapFocus } from "~/shared/lib/mapFocus";
import type { GlobeCameraState, GlobeEntryCamera, GlobeMarker } from "~/shared/ui/Globe/GlobeMap";

const NO_MARKERS: GlobeMarker[] = [];

type Props = {
  flight: Flight;
  diversion: Diversion | null;
  flightPath: FlightPathElement[];
  aircraftPath?: FlightPathElement[];
  insets: GlobeInsets;
  initialView: MapCameraView | null;
  onViewChange: (view: MapCameraView) => void;
  onFixClick: (ordinal: number) => void;
  focus: MapFocus | null;
  entryCamera?: GlobeEntryCamera | null;
  onCameraChange?: (camera: GlobeCameraState) => void;
  onReady?: () => void;
  /** Marks the page adds to the map, such as the airports it lists. */
  pageMarkers?: GlobeMarker[];
  /** Left to the page when it marks the ETOPS airports itself. */
  marksEtopsAirports?: boolean;
  openAirportId?: string | null;
  /** Left out where the flight's own airports open nothing. */
  onAirportClick?: (airportId: string) => void;
  className?: string;
};

export function FlightRouteGlobeMap({
  flight,
  diversion,
  flightPath,
  aircraftPath,
  insets,
  initialView,
  onViewChange,
  onFixClick,
  focus,
  entryCamera,
  onCameraChange,
  onReady,
  pageMarkers = NO_MARKERS,
  marksEtopsAirports,
  openAirportId,
  onAirportClick,
  className,
}: Props) {
  const plannedRoute = usePlannedRoute();

  return (
    <FlightGlobeMap
      flight={flight}
      diversion={diversion}
      flightPath={flightPath}
      aircraftPath={aircraftPath}
      plannedRoute={plannedRoute}
      insets={insets}
      initialView={initialView}
      onViewChange={onViewChange}
      onFixClick={onFixClick}
      focus={focus}
      withAirspace={true}
      entryCamera={entryCamera}
      onCameraChange={onCameraChange}
      onReady={onReady}
      pageMarkers={pageMarkers}
      marksEtopsAirports={marksEtopsAirports}
      openAirportId={openAirportId}
      onAirportClick={onAirportClick}
      className={className}
    />
  );
}
