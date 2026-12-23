import { Button } from "flowbite-react";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import type { Airport } from "~/features/airport/model/airport.model";
import { DiscordButton } from "~/features/flight/components/Map/FullScreen/Element/DiscordButton";
import { GitHubButton } from "~/features/flight/components/Map/FullScreen/Element/GitHubButton";
import { ThemeSwitchButton } from "~/features/flight/components/Map/FullScreen/Element/ThemeSwitchButton";
import { VerticalSeparator } from "~/features/flight/components/Map/FullScreen/Element/VerticalSeparator";
import { useMapProjection } from "~/features/flight/hooks/useMapProjection";
import { AirportCard } from "~/features/live-map/components/AirportCard";
import { LiveMapCanvas } from "~/features/live-map/components/Map/LiveMapCanvas";
import { LiveFlightList } from "~/features/live-map/components/Panel/LiveFlightList";
import { LiveMapPanel } from "~/features/live-map/components/Panel/LiveMapPanel";
import { LiveSearchResults } from "~/features/live-map/components/Panel/LiveSearchResults";
import { LiveSummary } from "~/features/live-map/components/Panel/LiveSummary";
import { PinnedFlightCard } from "~/features/live-map/components/Panel/PinnedFlightCard";
import { RecentFlightList } from "~/features/live-map/components/Panel/RecentFlightList";
import {
  chartedAirport,
  layoutBounds,
  northAnchor,
} from "~/features/live-map/model/calculation/airportLayout.calculation";
import {
  initialPanelMode,
  panelModeAfterMove,
  panelModeAfterPoll,
} from "~/features/live-map/model/calculation/livePanelMode.calculation";
import { flightsInPhase, groupByPhase, phaseCounts } from "~/features/live-map/model/calculation/livePhase.calculation";
import { searchLive } from "~/features/live-map/model/calculation/liveSearch.calculation";
import { liveTrackLine } from "~/features/live-map/model/calculation/liveTrack.calculation";
import {
  airlinesOf,
  airportTraffic,
  busiestAirports,
  flightsOfAirport,
} from "~/features/live-map/model/calculation/liveTraffic.calculation";
import {
  AIRLINES_SHOWN,
  AIRPORT_OUTLINE_MIN_ZOOM,
  AIRPORT_OUTLINES_READ_AT_MOST,
  type AirportLayout,
  AirportLayoutState,
  type AirportMarker,
  BUSIEST_AIRPORTS_SHOWN,
  EMPTY_LIVE_VIEW,
  type LiveFeed,
  LiveFeedState,
  type LiveFlight,
  type LiveFlightDetail,
  type LiveMapFocus,
  type LiveMapFrame,
  type LiveMapInsets,
  LivePanelMode,
  type LivePhase,
  type LiveView,
  LiveViewCause,
  type LiveViewChange,
  type RecentFlight,
} from "~/features/live-map/model/liveMap.model";
import { liveAirportOverlay, outlinedAirports } from "~/features/live-map/model/mapper/liveAirportLayers.mapper";
import { useElementSize } from "~/shared/hooks/useElementSize";
import { SHELL_BARS_QUERY, useMediaQuery } from "~/shared/hooks/useMediaQuery";
import type { Coordinates } from "~/shared/models/coordinates";

const NO_FLIGHTS: LiveFlight[] = [];
const NO_AIRPORT_IDS: string[] = [];
const PANEL_LEFT_INSET = 376;
const SHEET_GAP = 8;
const MESSAGE = "px-2 pt-4 text-sm text-gray-600 dark:text-gray-300";

function count(value: number): string {
  return value.toLocaleString("en-GB");
}

function clockTime(milliseconds: number): string {
  return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(new Date(milliseconds));
}

type Props = {
  feed: LiveFeed | null;
  state: LiveFeedState;
  airports: AirportMarker[];
  detail: LiveFlightDetail | null;
  recentFlights: RecentFlight[];
  airportOutlines: ReadonlyMap<string, Airport>;
  airportLayouts: ReadonlyMap<string, AirportLayout>;
  onSelectedFlightChange: (flightId: string | null) => void;
  onOutlinesWanted: (airportIds: string[]) => void;
  onShowAirportLayout: (airportId: string) => void;
  onHideAirportLayout: (airportId: string) => void;
};

export function LiveMapStage({
  feed,
  state,
  airports,
  detail,
  recentFlights,
  airportOutlines,
  airportLayouts,
  onSelectedFlightChange,
  onOutlinesWanted,
  onShowAirportLayout,
  onHideAirportLayout,
}: Props) {
  const [projection, setProjection] = useMapProjection("map-projection.live-map");
  const desktop = useMediaQuery(SHELL_BARS_QUERY);
  const { ref: panelRef, height: panelHeight } = useElementSize<HTMLElement>();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pinned, setPinned] = useState<LiveFlight | null>(null);
  const [airportIcao, setAirportIcao] = useState<string | null>(null);
  const [filterIcao, setFilterIcao] = useState<string | null>(null);
  const [openPhase, setOpenPhase] = useState<LivePhase | null>(null);
  const [mode, setMode] = useState<LivePanelMode | null>(null);
  const [view, setView] = useState<LiveView>(EMPTY_LIVE_VIEW);
  const [focus, setFocus] = useState<LiveMapFocus | null>(null);
  const [zoom, setZoom] = useState(0);
  const [center, setCenter] = useState<Coordinates | null>(null);
  const [frame, setFrame] = useState<LiveMapFrame | null>(null);
  const [framing, setFraming] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [airportFocused, setAirportFocused] = useState(false);
  const airportOpener = useRef<HTMLElement | null>(null);

  const flights = feed?.flights ?? NO_FLIGHTS;
  const flightsById = useMemo(() => new Map(flights.map((flight) => [flight.id, flight])), [flights]);
  const airportsByIcao = useMemo(() => new Map(airports.map((airport) => [airport.icaoCode, airport])), [airports]);
  const liveSelected = selectedId === null ? null : (flightsById.get(selectedId) ?? null);

  if (liveSelected !== null && liveSelected !== pinned) {
    setPinned(liveSelected);
  }

  const selected = liveSelected ?? (pinned !== null && pinned.id === selectedId ? pinned : null);
  const selectedPath = detail?.path;
  const selectedTrack = useMemo(() => liveTrackLine(selectedPath ?? [], selected), [selectedPath, selected]);
  const selectedAirport = airportIcao === null ? null : (airportsByIcao.get(airportIcao) ?? null);
  const inViewFlights = useMemo(() => flights.filter((flight) => view.flightIds.has(flight.id)), [flights, view]);
  const inViewAirports = useMemo(
    () => airports.filter((airport) => view.airportIcaoCodes.has(airport.icaoCode)),
    [airports, view],
  );
  const outlineKey =
    zoom < AIRPORT_OUTLINE_MIN_ZOOM
      ? ""
      : inViewAirports
          .slice(0, AIRPORT_OUTLINES_READ_AT_MOST)
          .map((airport) => airport.id)
          .join(",");
  const outlineIds = useMemo(() => (outlineKey === "" ? NO_AIRPORT_IDS : outlineKey.split(",")), [outlineKey]);
  const drawable = useMemo(
    () => (center === null ? null : chartedAirport(airportLayouts, center, zoom)),
    [airportLayouts, center, zoom],
  );
  const [charted, setCharted] = useState(drawable);
  if (drawable?.chart !== charted?.chart) {
    setCharted(drawable);
  }
  const chartedId = charted?.airport.id ?? null;
  const airportOverlay = useMemo(
    () => liveAirportOverlay(outlinedAirports(airportOutlines, airportLayouts, chartedId), selectedAirport?.id ?? null),
    [airportOutlines, airportLayouts, chartedId, selectedAirport],
  );
  const selectedLayout = selectedAirport === null ? null : (airportLayouts.get(selectedAirport.id) ?? null);
  const selectedBounds = useMemo(
    () =>
      selectedAirport === null || selectedLayout?.state !== AirportLayoutState.Shown
        ? null
        : layoutBounds(selectedLayout, selectedAirport),
    [selectedAirport, selectedLayout],
  );
  const airportAnchor = useMemo(() => (selectedBounds === null ? null : northAnchor(selectedBounds)), [selectedBounds]);

  // The map frames an airport once its layout has loaded, and only while it is still the one open: a visitor who has
  // closed its card or moved to another airport meanwhile is left where they are.
  if (framing !== null) {
    const layout = airportLayouts.get(framing);
    if (framing !== selectedAirport?.id || layout?.state === AirportLayoutState.Failed) {
      setFraming(null);
    } else if (layout?.state === AirportLayoutState.Shown) {
      setFraming(null);
      if (selectedBounds !== null) setFrame((current) => ({ key: (current?.key ?? 0) + 1, bounds: selectedBounds }));
    }
  }

  useEffect(() => {
    onOutlinesWanted(outlineIds);
  }, [outlineIds, onOutlinesWanted]);

  const showLayout = useCallback(
    (airportId: string) => {
      setFraming(airportId);
      onShowAirportLayout(airportId);
    },
    [onShowAirportLayout],
  );

  const searching = query.trim().length > 0;
  const filtering = filterIcao !== null;
  const listing = !searching && !filtering && mode === LivePanelMode.List;
  const labelled = listing ? inViewFlights : NO_FLIGHTS;
  const insets = useMemo<LiveMapInsets>(
    () => (desktop ? { left: PANEL_LEFT_INSET, bottom: 0 } : { left: 0, bottom: panelHeight + SHEET_GAP }),
    [desktop, panelHeight],
  );

  const loaded = feed !== null;
  const handleViewChange = useCallback(
    ({ view: next, zoom: nextZoom, center: nextCenter, cause }: LiveViewChange) => {
      const inView = next.flightIds.size;
      setView(next);
      setZoom(nextZoom);
      setCenter(nextCenter);
      if (!loaded) return;
      setMode((current) => {
        if (current === null) return initialPanelMode(inView);
        return cause === LiveViewCause.Move ? panelModeAfterMove(current, inView) : panelModeAfterPoll(current, inView);
      });
    },
    [loaded],
  );

  const focusOn = useCallback((latitude: number, longitude: number) => {
    setFocus({ key: Date.now(), latitude, longitude });
  }, []);

  const selectFlight = useCallback(
    (flightId: string) => {
      setSelectedId(flightId);
      onSelectedFlightChange(flightId);
      setExpanded(true);
      const flight = flightsById.get(flightId);
      if (flight !== undefined) focusOn(flight.position.latitude, flight.position.longitude);
    },
    [flightsById, focusOn, onSelectedFlightChange],
  );

  // On a phone the airport's card is the answer, so the flight list folds away under it; picking a flight does the
  // opposite, because its card is pinned in the list.
  const selectAirport = useCallback(
    (icaoCode: string) => {
      setAirportIcao(icaoCode);
      setExpanded(false);
      const airport = airportsByIcao.get(icaoCode);
      if (airport !== undefined) focusOn(airport.location.latitude, airport.location.longitude);
    },
    [airportsByIcao, focusOn],
  );

  const selectAirportOnMap = useCallback(
    (icaoCode: string) => {
      airportOpener.current = null;
      setAirportFocused(false);
      selectAirport(icaoCode);
    },
    [selectAirport],
  );

  // The airport's own map has no point to click, so a click anywhere on it brings its card back, and the map stays.
  const selectChartedAirport = useCallback((icaoCode: string) => {
    airportOpener.current = null;
    setAirportFocused(false);
    setAirportIcao(icaoCode);
    setExpanded(false);
  }, []);

  const openAirport = useCallback(
    (icaoCode: string) => {
      airportOpener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setAirportFocused(true);
      selectAirport(icaoCode);
    },
    [selectAirport],
  );

  const closeAirport = useCallback(() => {
    const opener = airportOpener.current;
    airportOpener.current = null;
    setAirportIcao(null);
    if (opener?.isConnected) opener.focus();
  }, []);

  const dismissAirport = useCallback(() => {
    airportOpener.current = null;
    setAirportIcao(null);
  }, []);

  const closeFlight = useCallback(() => {
    setSelectedId(null);
    setPinned(null);
    onSelectedFlightChange(null);
  }, [onSelectedFlightChange]);

  const listAirportFlights = useCallback((icaoCode: string) => {
    setFilterIcao(icaoCode);
    setQuery("");
    setExpanded(true);
  }, []);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (airportIcao !== null) {
        closeAirport();
      } else if (selectedId !== null) {
        closeFlight();
      }
    };
    window.addEventListener("keydown", closeOnEscape);

    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [airportIcao, selectedId, closeFlight, closeAirport]);

  const results = useMemo(() => searchLive(query, flights, airports), [query, flights, airports]);

  const submitQuery = () => {
    if (results.flightId !== null && results.flights.length === 0) {
      navigate(`/map/${results.flightId}`);
    } else if (results.flights.length === 1 && results.airports.length === 0) {
      selectFlight(results.flights[0].id);
    } else if (results.airports.length === 1 && results.flights.length === 0) {
      openAirport(results.airports[0].icaoCode);
    }
  };

  const filterAirport: AirportMarker | undefined = filterIcao === null ? undefined : airportsByIcao.get(filterIcao);
  const filteredFlights = useMemo(
    () => (filterIcao === null ? NO_FLIGHTS : flightsOfAirport(flights, filterIcao)),
    [flights, filterIcao],
  );

  const status =
    feed === null ? (
      state === LiveFeedState.Loading ? (
        <span>Finding live flights…</span>
      ) : null
    ) : filtering ? (
      <>
        <span className="flex-1">
          <span className="font-semibold text-gray-900 dark:text-white">
            {count(filteredFlights.length)} {filteredFlights.length === 1 ? "flight" : "flights"}
          </span>{" "}
          from or to {filterAirport?.icaoCode ?? filterIcao}
        </span>
        <Button color="alternative" size="xs" onClick={() => setFilterIcao(null)}>
          Show all
        </Button>
      </>
    ) : (
      <span>
        <span className="font-semibold text-gray-900 dark:text-white">{count(flights.length)} live</span> ·{" "}
        {count(inViewFlights.length)} in view
      </span>
    );

  const notice =
    state !== LiveFeedState.Unavailable ? null : feed === null ? (
      <p role="alert" className="text-xs text-red-700 dark:text-red-400">
        Live positions aren’t available right now. Trying again every 10 seconds.
      </p>
    ) : (
      <p role="status" className="text-xs text-red-700 dark:text-red-400">
        Positions stopped updating at {clockTime(feed.receivedAt)}. Trying again every 10 seconds.
      </p>
    );

  const content = (() => {
    if (searching) {
      return (
        <LiveSearchResults
          query={query}
          results={results}
          selectedId={selectedId}
          onSelectFlight={selectFlight}
          onSelectAirport={openAirport}
        />
      );
    }

    if (feed === null) {
      return null;
    }

    if (filtering) {
      return filteredFlights.length === 0 ? (
        <p className={MESSAGE}>Nobody is flying from or to here right now.</p>
      ) : (
        <LiveFlightList
          groups={groupByPhase(filteredFlights)}
          selectedId={selectedId}
          onSelect={selectFlight}
          withHeadings={true}
          resetKey={`airport:${filterIcao}`}
        />
      );
    }

    if (flights.length === 0) {
      return (
        <>
          <p className={MESSAGE}>Nobody is on a public flight right now. Airports stay on the map.</p>
          <RecentFlightList flights={recentFlights} />
        </>
      );
    }

    if (mode === LivePanelMode.Summary) {
      return (
        <LiveSummary
          phases={phaseCounts(inViewFlights)}
          openPhase={openPhase}
          openPhaseFlights={openPhase === null ? NO_FLIGHTS : flightsInPhase(inViewFlights, openPhase)}
          busiest={busiestAirports(inViewAirports, flights, BUSIEST_AIRPORTS_SHOWN)}
          airlines={airlinesOf(inViewFlights, AIRLINES_SHOWN)}
          selectedId={selectedId}
          onTogglePhase={(phase) => setOpenPhase((current) => (current === phase ? null : phase))}
          onSelectFlight={selectFlight}
          onSelectAirport={openAirport}
        />
      );
    }

    if (inViewFlights.length === 0) {
      return <p className={MESSAGE}>No live flights in view. Zoom out, or search for one.</p>;
    }

    return (
      <LiveFlightList
        groups={groupByPhase(inViewFlights)}
        selectedId={selectedId}
        onSelect={selectFlight}
        withHeadings={true}
        resetKey="in-view"
      />
    );
  })();

  const airportCard =
    selectedAirport === null ? null : (
      <AirportCard
        key={selectedAirport.icaoCode}
        traffic={airportTraffic(selectedAirport, flights)}
        focusOnOpen={airportFocused}
        layout={selectedLayout}
        onClose={closeAirport}
        onSelectFlight={selectFlight}
        onListFlights={listAirportFlights}
        onShowLayout={() => showLayout(selectedAirport.id)}
        onHideLayout={() => onHideAirportLayout(selectedAirport.id)}
      />
    );

  return (
    <div className="relative h-full w-full overflow-hidden bg-gray-100 dark:bg-gray-950">
      <Suspense fallback={<div className="absolute inset-0 animate-pulse bg-gray-100 dark:bg-gray-900" />}>
        <LiveMapCanvas
          flights={flights}
          airports={airports}
          selected={selected}
          selectedTrack={selectedTrack}
          selectedAirport={selectedAirport}
          labelled={labelled}
          projection={projection}
          insets={insets}
          focus={focus}
          airportCard={airportCard}
          airportOverlay={airportOverlay}
          airportAnchor={airportAnchor}
          charted={charted}
          airportFrame={frame}
          onProjectionChange={setProjection}
          onSelectFlight={selectFlight}
          onSelectAirport={selectAirportOnMap}
          onChartClick={selectChartedAirport}
          onEmptyClick={dismissAirport}
          onViewChange={handleViewChange}
        />
      </Suspense>
      <LiveMapPanel
        panelRef={panelRef}
        query={query}
        onQueryChange={setQuery}
        onQuerySubmit={submitQuery}
        status={status}
        notice={notice}
        expanded={expanded}
        onExpandedChange={setExpanded}
      >
        {selected !== null && feed !== null && (
          <PinnedFlightCard
            flight={selected}
            detail={detail}
            receivedAt={feed.receivedAt}
            departure={airportsByIcao.get(selected.departure.icaoCode)}
            destination={airportsByIcao.get(selected.destination.icaoCode)}
            isLive={liveSelected !== null}
            onClose={closeFlight}
          />
        )}
        {content}
      </LiveMapPanel>
      <div className="absolute top-4 right-4 z-20 hidden items-center gap-3 sm:flex">
        <ThemeSwitchButton />
        <VerticalSeparator />
        <DiscordButton />
        <GitHubButton />
      </div>
    </div>
  );
}
