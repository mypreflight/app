import type { Diversion } from "~/features/diversion";
import { FlightGlobeMap } from "~/features/flight/components/Map/Box/FlightGlobeMap";
import { useAuthorizedLayoutServices } from "~/features/flight/hooks/useAirportLayoutData";
import type { Flight, FlightPathElement } from "~/features/flight/model/flight.model";
import { usePlannedRoute } from "~/features/route/hooks/useRouteBriefing";
import type { GlobeInsets } from "~/shared/lib/globeCamera";
import type { MapCameraView } from "~/shared/lib/mapCameraView";
import type { MapFocus } from "~/shared/lib/mapFocus";
import type { GlobeCameraState, GlobeEntryCamera } from "~/shared/ui/Globe/GlobeMap";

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
  className,
}: Props) {
  const plannedRoute = usePlannedRoute();
  const layoutServices = useAuthorizedLayoutServices();

  return (
    <FlightGlobeMap
      flight={flight}
      diversion={diversion}
      flightPath={flightPath}
      aircraftPath={aircraftPath}
      plannedRoute={plannedRoute}
      layoutServices={layoutServices}
      insets={insets}
      initialView={initialView}
      onViewChange={onViewChange}
      onFixClick={onFixClick}
      focus={focus}
      withAirspace={true}
      entryCamera={entryCamera}
      onCameraChange={onCameraChange}
      onReady={onReady}
      className={className}
    />
  );
}
