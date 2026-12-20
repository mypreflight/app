import { useCallback, useState } from "react";
import { type AirportLayout, AirportLayoutState } from "~/features/live-map/model/liveMap.model";
import { usePublicApi } from "~/shared/api/usePublicApi";

export type AirportLayouts = {
  layouts: ReadonlyMap<string, AirportLayout>;
  show: (airportId: string) => void;
  hide: (airportId: string) => void;
};

const LOADING: AirportLayout = {
  state: AirportLayoutState.Loading,
  airport: null,
  runways: [],
  terminals: [],
  gates: [],
  parkingPositions: [],
};

// An airport's runways, terminals, gates and stands, read when a visitor asks for them and kept for the visit, so
// hiding and showing them again reads nothing.
export function useAirportLayouts(): AirportLayouts {
  const {
    publicLiveMapService,
    publicRunwayService,
    publicTerminalService,
    publicGateService,
    publicParkingPositionService,
  } = usePublicApi();
  const [layouts, setLayouts] = useState<ReadonlyMap<string, AirportLayout>>(new Map());

  const put = useCallback((airportId: string, layout: AirportLayout) => {
    setLayouts((current) => new Map(current).set(airportId, layout));
  }, []);

  const show = useCallback(
    (airportId: string) => {
      const known = layouts.get(airportId);
      if (known?.state === AirportLayoutState.Loading || known?.state === AirportLayoutState.Shown) return;
      if (known?.state === AirportLayoutState.Hidden) {
        put(airportId, { ...known, state: AirportLayoutState.Shown });
        return;
      }

      put(airportId, LOADING);
      Promise.all([
        publicLiveMapService.fetchAirport(airportId),
        publicRunwayService.fetchAll(airportId),
        publicTerminalService.fetchAll(airportId),
        publicGateService.fetchAll(airportId),
        publicParkingPositionService.fetchAll(airportId),
      ])
        .then(([airport, runways, terminals, gates, parkingPositions]) =>
          put(airportId, { state: AirportLayoutState.Shown, airport, runways, terminals, gates, parkingPositions }),
        )
        .catch((error: unknown) => {
          console.error("Cannot read the airport's layout", error);
          put(airportId, { ...LOADING, state: AirportLayoutState.Failed });
        });
    },
    [
      layouts,
      put,
      publicLiveMapService,
      publicRunwayService,
      publicTerminalService,
      publicGateService,
      publicParkingPositionService,
    ],
  );

  const hide = useCallback(
    (airportId: string) => {
      const known = layouts.get(airportId);
      if (known?.state === AirportLayoutState.Shown) put(airportId, { ...known, state: AirportLayoutState.Hidden });
    },
    [layouts, put],
  );

  return { layouts, show, hide };
}
