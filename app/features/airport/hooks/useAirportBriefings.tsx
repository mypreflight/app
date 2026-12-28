import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "~/app-state/useAuth";
import type { AirportWeather } from "~/features/airport/hooks/useAirportWeather";
import { usePinnedAirports } from "~/features/airport/hooks/usePinnedAirports";
import type { Airport } from "~/features/airport/model/airport.model";
import type { AirportClosures } from "~/features/airport/model/closure.model";
import { loadAirportMap } from "~/features/airport-map/infra/loadAirportMap";
import type { AirportMap } from "~/features/airport-map/model/airportMap.model";
import type { Notam } from "~/features/notam/model/notam.model";
import type { ParkingPosition } from "~/features/parking-position";
import type { Runway } from "~/features/runway";
import type { Terminal } from "~/features/terminal";
import { UserRole } from "~/features/user/model/user.model";
import { useApi } from "~/shared/api/useApi";
import { MINUTE_MS } from "~/shared/lib/time";
import type { Refreshed } from "~/shared/models/refreshed";

export const WEATHER_REFRESH_MS = MINUTE_MS;
export const NOTAMS_REFRESH_MS = 10 * MINUTE_MS;
/** The API asks its sources at most every 5 minutes, and answers at once in between. */
const OPENED_WEATHER_MS = MINUTE_MS;

export type AirportNotams = { status: "loading" } | { status: "ready"; notams: Notam[] | null };

export type AirportBriefing = {
  airport: Airport | null;
  runways: Runway[];
  terminals: Terminal[];
  parkingPositions: ParkingPosition[];
  groundMap: AirportMap | null;
  weather: AirportWeather;
  notams: AirportNotams;
  closures: Refreshed<AirportClosures>;
  refreshedAt: Date | null;
};

const EMPTY_BRIEFING: AirportBriefing = {
  airport: null,
  runways: [],
  terminals: [],
  parkingPositions: [],
  groundMap: null,
  weather: { status: "loading" },
  notams: { status: "loading" },
  closures: { status: "loading" },
  refreshedAt: null,
};

type AirportBriefingsContextValue = {
  briefingFor: (airportId: string) => AirportBriefing;
  bringWeatherUpToDate: (airportId: string) => Promise<void>;
};

function orNone<T>(records: Promise<T[]>): Promise<T[]> {
  return records.catch((): T[] => []);
}

const AirportBriefingsContext = createContext<AirportBriefingsContextValue | null>(null);

type Props = {
  children: ReactNode;
};

export function AirportBriefingsProvider({ children }: Props) {
  const { user } = useAuth();
  const { pinned } = usePinnedAirports();
  const { airportService, runwayService, terminalService, parkingPositionService, gateService } = useApi();
  const [briefings, setBriefings] = useState<Record<string, AirportBriefing>>({});
  const requested = useRef(new Set<string>());
  const notamsFetchedAt = useRef(new Map<string, number>());
  const isPilot = user?.role === UserRole.CabinCrew;
  const ids = useMemo(() => (isPilot ? pinned.map((airport) => airport.id) : []), [isPilot, pinned]);

  const update = useCallback((airportId: string, change: Partial<AirportBriefing>) => {
    setBriefings((current) => ({
      ...current,
      [airportId]: { ...(current[airportId] ?? EMPTY_BRIEFING), ...change },
    }));
  }, []);

  const readWeather = useCallback(
    (airportId: string) =>
      airportService.fetchWeather(airportId).then(
        (reports) => update(airportId, { weather: { status: "ready", reports }, refreshedAt: new Date() }),
        () =>
          setBriefings((current) =>
            current[airportId]?.weather.status === "ready"
              ? current
              : {
                  ...current,
                  [airportId]: { ...(current[airportId] ?? EMPTY_BRIEFING), weather: { status: "failed" } },
                },
          ),
      ),
    [airportService, update],
  );

  const bringWeatherUpToDate = useCallback(
    async (airportId: string) => {
      await airportService.bringWeatherUpToDate(airportId);
      await readWeather(airportId);
    },
    [airportService, readWeather],
  );

  const refreshLive = useCallback(
    (airportId: string) => {
      readWeather(airportId);
      airportService.fetchClosures(airportId).then(
        (value) => update(airportId, { closures: { status: "ready", value } }),
        () =>
          setBriefings((current) =>
            current[airportId]?.closures.status === "ready"
              ? current
              : {
                  ...current,
                  [airportId]: { ...(current[airportId] ?? EMPTY_BRIEFING), closures: { status: "failed" } },
                },
          ),
      );
      const lastNotams = notamsFetchedAt.current.get(airportId) ?? 0;

      if (Date.now() - lastNotams < NOTAMS_REFRESH_MS) {
        return;
      }

      notamsFetchedAt.current.set(airportId, Date.now());
      airportService.fetchNotams(airportId).then(
        (notams) => update(airportId, { notams: { status: "ready", notams } }),
        () => update(airportId, { notams: { status: "ready", notams: null } }),
      );
    },
    [airportService, readWeather, update],
  );

  const loadLayout = useCallback(
    (airportId: string) => {
      const report = (what: string) => (error: unknown) => console.error(`Cannot fetch the airport ${what}`, error);

      airportService.fetchById(airportId).then((airport) => update(airportId, { airport }), report("details"));
      const runways = runwayService.fetchAll(airportId);
      const terminals = terminalService.fetchAll(airportId);
      const parkingPositions = parkingPositionService.fetchAll(airportId);
      const gates = gateService.fetchAll(airportId);
      const records = Promise.all([orNone(runways), orNone(terminals), orNone(parkingPositions), orNone(gates)]).then(
        (loaded) => ({
          runways: loaded[0],
          terminals: loaded[1],
          parkingPositions: loaded[2],
          gates: loaded[3],
        }),
      );

      runways.then((loaded) => update(airportId, { runways: loaded }), report("runways"));
      terminals.then((loaded) => update(airportId, { terminals: loaded }), report("terminals"));
      parkingPositions.then((loaded) => update(airportId, { parkingPositions: loaded }), report("parking stands"));
      loadAirportMap(airportId, records).then((groundMap) => update(airportId, { groundMap }), report("ground map"));
    },
    [airportService, runwayService, terminalService, parkingPositionService, gateService, update],
  );

  useEffect(() => {
    for (const airportId of ids) {
      if (!requested.current.has(airportId)) {
        requested.current.add(airportId);
        loadLayout(airportId);
        refreshLive(airportId);
      }
    }
  }, [ids, loadLayout, refreshLive]);

  useEffect(() => {
    if (ids.length === 0) {
      return;
    }

    const refreshAll = () => {
      if (document.visibilityState === "visible") {
        ids.forEach(refreshLive);
      }
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        refreshAll();
      }
    };
    const timer = window.setInterval(refreshAll, WEATHER_REFRESH_MS);
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [ids, refreshLive]);

  const briefingFor = useCallback((airportId: string) => briefings[airportId] ?? EMPTY_BRIEFING, [briefings]);
  const value = useMemo(() => ({ briefingFor, bringWeatherUpToDate }), [briefingFor, bringWeatherUpToDate]);

  return <AirportBriefingsContext.Provider value={value}>{children}</AirportBriefingsContext.Provider>;
}

/** The briefing of the pinned airport the pilot has open, which also keeps its weather up to date. */
export function useAirportBriefing(airportId: string): AirportBriefing {
  const context = useContext(AirportBriefingsContext);

  if (!context) {
    throw new Error("useAirportBriefing must be used within an AirportBriefingsProvider");
  }

  const { briefingFor, bringWeatherUpToDate } = context;

  useEffect(() => {
    bringWeatherUpToDate(airportId);
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") bringWeatherUpToDate(airportId);
    }, OPENED_WEATHER_MS);

    return () => window.clearInterval(timer);
  }, [bringWeatherUpToDate, airportId]);

  return briefingFor(airportId);
}
