import { useEffect, useState } from "react";
import { useMap, useMapEvents } from "react-leaflet";
import { useMapSettings } from "~/app-state/useMapSettings";
import type { RunwaysInUse } from "~/features/airport/model/atis.model";
import { AirportPaneLayer } from "~/features/flight/components/Map/Element/AirportPaneLayer";
import { RUNWAYS_PANE } from "~/features/flight/components/Map/Element/airportPanes";
import { RunwayApproach } from "~/features/flight/components/Map/Element/RunwayApproach";
import { RunwayLines } from "~/features/flight/components/Map/Element/RunwayLines";
import { RunwayStatusLayer } from "~/features/flight/components/Map/Element/RunwayStatusLayer";
import {
  RUNWAY_APPROACH_ZOOM_THRESHOLD,
  RUNWAY_ZOOM_THRESHOLD,
} from "~/features/flight/components/Map/Element/zoomThresholds";
import { pickRunways } from "~/features/flight/model/calculation/airportLayoutFilters.calculation";
import type { Runway } from "~/features/runway";

const NO_RUNWAYS_IN_USE: RunwaysInUse = { arrival: [], departure: [] };

type RunwaySource = {
  fetchAll: (airportId: string) => Promise<Runway[]>;
};

type Props = {
  runwayService: RunwaySource;
  departureAirportId: string;
  destinationAirportId: string;
  departureRunwayId: string | null;
  arrivalRunwayId: string | null;
};

export function TrackingRunwaysLayer({
  runwayService,
  departureAirportId,
  destinationAirportId,
  departureRunwayId,
  arrivalRunwayId,
}: Props) {
  const map = useMap();
  const { mapSettings } = useMapSettings();
  const [zoom, setZoom] = useState(map.getZoom());
  const [departureRunways, setDepartureRunways] = useState<Runway[]>([]);
  const [destinationRunways, setDestinationRunways] = useState<Runway[]>([]);

  useMapEvents({
    zoomend: () => setZoom(map.getZoom()),
  });

  useEffect(() => {
    runwayService.fetchAll(departureAirportId).then(setDepartureRunways);
  }, [runwayService, departureAirportId]);

  useEffect(() => {
    runwayService.fetchAll(destinationAirportId).then(setDestinationRunways);
  }, [runwayService, destinationAirportId]);

  if (zoom < RUNWAY_APPROACH_ZOOM_THRESHOLD) return null;

  const visibleDeparture = pickRunways(departureRunways, departureRunwayId, mapSettings.runwayDisplay);
  const visibleArrival = pickRunways(destinationRunways, arrivalRunwayId, mapSettings.runwayDisplay);
  const showRunways = zoom >= RUNWAY_ZOOM_THRESHOLD;
  const flightRunwayIds = [departureRunwayId, arrivalRunwayId].filter((id) => id !== null);

  return (
    <>
      <RunwayApproach runways={visibleDeparture} selectedRunwayId={departureRunwayId} />
      <RunwayApproach runways={visibleArrival} selectedRunwayId={arrivalRunwayId} />
      {showRunways && (
        <AirportPaneLayer pane={RUNWAYS_PANE}>
          <RunwayLines runways={visibleDeparture} flightRunwayIds={flightRunwayIds} />
          <RunwayLines runways={visibleArrival} flightRunwayIds={flightRunwayIds} />
        </AirportPaneLayer>
      )}
      {showRunways && (
        <RunwayStatusLayer
          runways={[...visibleDeparture, ...visibleArrival]}
          runwaysInUse={NO_RUNWAYS_IN_USE}
          closedRunwayIds={[]}
          atis="not-read"
          flightRunwayIds={flightRunwayIds}
        />
      )}
    </>
  );
}
