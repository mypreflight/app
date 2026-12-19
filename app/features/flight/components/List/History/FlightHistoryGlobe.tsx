import { useThemeMode } from "flowbite-react";
import { useMemo, useState } from "react";
import { airportGlobeMarkers } from "~/features/flight/components/Map/Globe/globeMarkers";
import { useRouteFade } from "~/features/flight/hooks/useRouteFade";
import {
  historyActiveSources,
  historyAirportIds,
  historyAirports,
  historyFlightPoints,
  historyOverviewPoints,
  historyOverviewSources,
} from "~/features/flight/model/calculation/historyOverview.calculation";
import type { HistoryFlight } from "~/features/flight/model/flightHistory.model";
import { HISTORY_HIT_LAYER, type HistoryTracks } from "~/features/flight/model/historyOverview.model";
import { historyOverviewOverlay } from "~/features/flight/model/mapper/historyOverview.mapper";
import type { GlobeInsets } from "~/shared/lib/globeCamera";
import {
  type GlobeCameraState,
  type GlobeCameraTarget,
  type GlobeEntryCamera,
  GlobeMap,
  type GlobeMarker,
} from "~/shared/ui/Globe/GlobeMap";

type Props = {
  flights: HistoryFlight[];
  shownFlights: HistoryFlight[];
  tracks: HistoryTracks;
  hoveredId: string | null;
  selectedId: string | null;
  overviewInsets: GlobeInsets;
  flightInsets: GlobeInsets;
  entryCamera: GlobeEntryCamera | null;
  onHover: (flightId: string | null) => void;
  onOpen: (flightId: string) => void;
  onCameraChange: (camera: GlobeCameraState) => void;
};

const OVERVIEW_FLIGHTS = 10;

function flightIdOf(properties: Record<string, unknown> | null): string | null {
  return typeof properties?.id === "string" ? properties.id : null;
}

export function FlightHistoryGlobe({
  flights,
  shownFlights,
  tracks,
  hoveredId,
  selectedId,
  overviewInsets,
  flightInsets,
  entryCamera,
  onHover,
  onOpen,
  onCameraChange,
}: Props) {
  const { computedMode } = useThemeMode();
  const theme = computedMode === "dark" ? "dark" : "light";
  const shownIds = useMemo(() => new Set(shownFlights.map((flight) => flight.id)), [shownFlights]);
  const airports = useMemo(() => historyAirports(flights), [flights]);
  const routes = useRouteFade(shownIds);
  const drawnAirportIds = useMemo(
    () => historyAirportIds(flights.filter((flight) => routes.ids.has(flight.id))),
    [flights, routes.ids],
  );
  const activeId = selectedId ?? (hoveredId !== null && routes.ids.has(hoveredId) ? hoveredId : null);
  const active = flights.find((flight) => flight.id === activeId) ?? null;
  const sources = useMemo(
    () => historyOverviewSources(tracks, airports, routes.ids, drawnAirportIds),
    [tracks, airports, routes.ids, drawnAirportIds],
  );
  const activeTrack = activeId === null ? undefined : tracks.get(activeId);
  const activeSources = useMemo(() => historyActiveSources(activeTrack), [activeTrack]);
  const receded = selectedId !== null;
  const overlay = useMemo(
    () => historyOverviewOverlay({ sources, activeSources, receded, theme, fadePhase: routes.phase }),
    [sources, activeSources, receded, theme, routes.phase],
  );

  const [overview] = useState(
    (): GlobeCameraTarget => ({
      key: "history-overview",
      kind: "fit",
      points: historyOverviewPoints(flights.slice(0, OVERVIEW_FLIGHTS)),
    }),
  );
  const selected = flights.find((flight) => flight.id === selectedId) ?? null;
  const selectedTrack = selectedId === null ? undefined : tracks.get(selectedId);
  const target = useMemo(
    (): GlobeCameraTarget =>
      selected === null
        ? overview
        : { key: `history-flight-${selected.id}`, kind: "fit", points: historyFlightPoints(selected, selectedTrack) },
    [overview, selected, selectedTrack],
  );

  const markers = useMemo(
    (): GlobeMarker[] =>
      active === null
        ? []
        : [...airportGlobeMarkers(active.departureAirport), ...airportGlobeMarkers(active.destinationAirport)],
    [active],
  );

  return (
    <GlobeMap
      overlay={overlay}
      target={target}
      insets={selected === null ? overviewInsets : flightInsets}
      markers={markers}
      clickableLayer={HISTORY_HIT_LAYER}
      onFeatureHover={(properties) => onHover(flightIdOf(properties))}
      onFeatureClick={(properties) => {
        const flightId = flightIdOf(properties);
        if (flightId !== null) onOpen(flightId);
      }}
      entryCamera={entryCamera}
      onCameraChange={onCameraChange}
      className="bg-transparent dark:bg-transparent"
    />
  );
}
