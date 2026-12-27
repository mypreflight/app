import { useThemeMode } from "flowbite-react";
import L, { type LatLngTuple } from "leaflet";
import React, { useMemo, useState } from "react";
import ReactDOMServer from "react-dom/server";
import { CircleMarker, Marker, Polygon, Polyline, useMap, useMapEvents } from "react-leaflet";
import type { Airport } from "~/features/airport/model/airport.model";
import { AirportDot } from "~/features/flight/components/Map/Element/AirportDot";
import { RingLabel } from "~/features/route/components/Chart/RingLabel";
import type { RouteBriefingState } from "~/features/route/hooks/useRouteBriefing";
import { etopsRings, ringAirports } from "~/features/route/model/calculation/etopsRings.calculation";
import { ringArcs, ringLabels } from "~/features/route/model/calculation/ringArcs.calculation";
import { routeFixMarks } from "~/features/route/model/calculation/routeFixMarks.calculation";
import {
  flownTrack,
  routeLine,
  routeProgress,
  trackLine,
} from "~/features/route/model/calculation/routeGeometry.calculation";
import type { EtopsRing } from "~/features/route/model/etopsRings.model";
import {
  casingColor,
  ETOPS_REACH_OPACITY,
  etopsLineColor,
  etopsReachColor,
  routeLineColor,
} from "~/features/route/model/mapper/chartColors.mapper";
import { fixLabelClassName } from "~/features/route/model/mapper/routeFixMarks.mapper";
import type { EtopsBriefing } from "~/features/route/model/route.model";
import type { RouteFixMark } from "~/features/route/model/routeFixMarks.model";
import type { FixInsight } from "~/features/route/model/routeInsights.model";
import {
  ETOPS_LIMIT,
  ETOPS_REACH,
  FIX_DOT,
  LINE_CASING_OPACITY,
  ROUTE_AHEAD,
  ROUTE_PASSED,
} from "~/features/route/model/routeStyle.model";
import type { AssignedRunways } from "~/features/runway/hooks/useAssignedRunways";
import { escapeHtml } from "~/shared/lib/escapeHtml";
import { ROUTE_LINE_SMOOTH_FACTOR } from "~/shared/lib/greatCircle";
import { RUNWAY_COLOR } from "~/shared/lib/mapColors";
import { shiftPath, shiftPoint, WORLD_COPIES } from "~/shared/lib/worldCopies";

const TRACK_STYLE = { color: RUNWAY_COLOR, weight: 2.5, opacity: 0.85, dashArray: "2 8" };

type LayerProps = Props & { offset: number };

type Props = {
  briefing: EtopsBriefing;
  airports: Map<string, Airport>;
  insights: FixInsight[];
  runways: AssignedRunways;
  selectedOrdinal: number | null;
  onSelect: (ordinal: number) => void;
  showRings?: boolean;
  /** Where the aircraft is while the flight is in the air. */
  aircraft?: LatLngTuple | null;
};

type RingsProps = {
  briefing: EtopsBriefing;
  airports: Map<string, Airport>;
  offset: number;
  marksAirports: boolean;
};

function ringLabelIcon(ring: EtopsRing) {
  return new L.DivIcon({
    html: ReactDOMServer.renderToString(<RingLabel ring={ring} />),
    className: "map-marker",
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

function airportIcon(icaoCode: string) {
  return new L.DivIcon({
    html: ReactDOMServer.renderToString(<AirportDot icaoCode={icaoCode} tone="etops" />),
    className: "map-marker",
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

const PASSIVE_FIX_CLASS = "map-fix-passive";

function isSelectable(mark: RouteFixMark): boolean {
  return mark.ordinal !== null;
}

function fixLabelIcon(mark: RouteFixMark, isWaiting: boolean) {
  const point = mark.etops ? '<span class="map-etops-point"></span>' : "";

  return new L.DivIcon({
    html: `${point}<span class="${fixLabelClassName(mark, isWaiting)}" data-fix="${mark.key}">${escapeHtml(mark.name)}</span>`,
    className: isSelectable(mark) ? "map-marker" : `map-marker ${PASSIVE_FIX_CLASS}`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

const FIX_HIT_RADIUS = 9;

function highlightFixLabel(container: HTMLElement, key: string, active: boolean) {
  for (const label of container.querySelectorAll(`.map-fix-label[data-fix="${key}"]`)) {
    label.classList.toggle("map-fix-label--active", active);
  }
}

function fixPositions(briefing: EtopsBriefing): LatLngTuple[] {
  return briefing.route.fixes.map(({ latitude, longitude }) => [latitude, longitude]);
}

/** The map's zoom once it rests, which decides what has room for its name. */
function useRestingZoom(): number {
  const map = useMap();
  const [zoom, setZoom] = useState(() => map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });

  return zoom;
}

function EtopsRings({ briefing, airports, offset, marksAirports }: RingsProps) {
  const { computedMode } = useThemeMode();
  const color = etopsLineColor(computedMode);
  const zoom = useRestingZoom();
  const rings = useMemo(() => etopsRings(briefing.etops, airports), [briefing, airports]);
  const { arcs, labels, centres } = useMemo(() => {
    const route = fixPositions(briefing);

    return { arcs: ringArcs(rings, route), labels: ringLabels(rings, route), centres: ringAirports(rings, route) };
  }, [rings, briefing]);

  return (
    <>
      {rings
        .filter(({ kind }) => kind === "threshold")
        .map((ring) => (
          <Polygon
            key={ring.key}
            positions={shiftPath(ring.path, offset)}
            smoothFactor={ROUTE_LINE_SMOOTH_FACTOR}
            interactive={false}
            pathOptions={{
              color,
              weight: ETOPS_REACH.width,
              opacity: ETOPS_REACH.opacity,
              dashArray: ETOPS_REACH.dash,
              fillColor: etopsReachColor(computedMode),
              fillOpacity: ETOPS_REACH_OPACITY[computedMode],
            }}
          />
        ))}
      {arcs.map((arc) => (
        <React.Fragment key={arc.key}>
          <Polyline
            positions={shiftPath(arc.path, offset)}
            interactive={false}
            pathOptions={{ color: casingColor(computedMode), weight: ETOPS_LIMIT.casing, opacity: LINE_CASING_OPACITY }}
          />
          <Polyline
            positions={shiftPath(arc.path, offset)}
            interactive={false}
            pathOptions={{ color, weight: ETOPS_LIMIT.width, opacity: ETOPS_LIMIT.opacity }}
          />
        </React.Fragment>
      ))}
      {marksAirports &&
        centres.map(({ icaoCode, position }) => (
          <Marker
            key={icaoCode}
            position={shiftPoint(position, offset)}
            icon={airportIcon(icaoCode)}
            interactive={false}
          />
        ))}
      {labels
        .filter(({ shownFrom }) => shownFrom <= zoom)
        .map(({ key, ring, position }) => (
          <Marker key={key} position={shiftPoint(position, offset)} icon={ringLabelIcon(ring)} interactive={false} />
        ))}
    </>
  );
}

function RouteLayer({
  briefing,
  airports,
  insights,
  runways,
  selectedOrdinal,
  onSelect,
  offset,
  showRings = true,
  aircraft = null,
}: LayerProps) {
  const map = useMap();
  const zoom = useRestingZoom();
  const { computedMode } = useThemeMode();
  const color = routeLineColor(computedMode);
  const casing = casingColor(computedMode);
  const line = useMemo(() => routeLine(briefing, runways), [briefing, runways]);
  const { passed, ahead } = useMemo(() => routeProgress(line, aircraft), [line, aircraft]);
  const track = useMemo(() => trackLine(flownTrack(briefing)), [briefing]);
  const marks = useMemo(() => {
    const rings = etopsRings(briefing.etops, airports);

    return routeFixMarks(insights, briefing.etops, rings, ringLabels(rings, fixPositions(briefing)), aircraft);
  }, [insights, briefing, airports, aircraft]);
  const isNamed = (mark: RouteFixMark) => mark.namedFrom <= zoom;
  const named = marks.filter(({ isAirport }) => !isAirport);
  const dotted = named.filter((mark) => !mark.etops && isNamed(mark));
  const selected = insights.find((insight) => insight.fix.ordinal === selectedOrdinal) ?? null;
  const selectMark = (mark: RouteFixMark) => {
    if (mark.ordinal !== null) {
      onSelect(mark.ordinal);
    }
  };

  return (
    <>
      {showRings && <EtopsRings briefing={briefing} airports={airports} offset={offset} marksAirports={true} />}

      {track.length > 1 && (
        <Polyline
          pathOptions={TRACK_STYLE}
          positions={shiftPath(track, offset)}
          smoothFactor={ROUTE_LINE_SMOOTH_FACTOR}
        />
      )}

      {passed.length > 1 && (
        <Polyline
          pathOptions={{ color, weight: ROUTE_PASSED.width, opacity: ROUTE_PASSED.opacity }}
          positions={shiftPath(passed, offset)}
          smoothFactor={ROUTE_LINE_SMOOTH_FACTOR}
        />
      )}
      {ahead.length > 1 && (
        <>
          <Polyline
            pathOptions={{ color: casing, weight: ROUTE_AHEAD.casing, opacity: LINE_CASING_OPACITY }}
            positions={shiftPath(ahead, offset)}
            smoothFactor={ROUTE_LINE_SMOOTH_FACTOR}
          />
          <Polyline
            pathOptions={{ color, weight: ROUTE_AHEAD.width, opacity: ROUTE_AHEAD.opacity }}
            positions={shiftPath(ahead, offset)}
            smoothFactor={ROUTE_LINE_SMOOTH_FACTOR}
          />
        </>
      )}

      {named.map((mark) => (
        <Marker
          key={`label-${mark.key}`}
          position={shiftPoint(mark.position, offset)}
          icon={fixLabelIcon(mark, !isNamed(mark))}
          keyboard={isSelectable(mark)}
          eventHandlers={{ click: () => selectMark(mark) }}
        />
      ))}

      {dotted.map((mark) => (
        <CircleMarker
          key={mark.key}
          center={shiftPoint(mark.position, offset)}
          radius={FIX_DOT.radius}
          interactive={false}
          pathOptions={{ color, weight: FIX_DOT.stroke, fillColor: casing, fillOpacity: 1 }}
        />
      ))}

      {marks.map((mark) => (
        <CircleMarker
          key={`hit-${mark.key}`}
          center={shiftPoint(mark.position, offset)}
          radius={FIX_HIT_RADIUS}
          className={isSelectable(mark) ? undefined : PASSIVE_FIX_CLASS}
          pathOptions={{ stroke: false, fillOpacity: 0 }}
          eventHandlers={{
            click: () => selectMark(mark),
            mouseover: () => highlightFixLabel(map.getContainer(), mark.key, true),
            mouseout: () => highlightFixLabel(map.getContainer(), mark.key, false),
          }}
        />
      ))}

      {selected !== null && (
        <CircleMarker
          center={shiftPoint([selected.fix.latitude, selected.fix.longitude], offset)}
          radius={6}
          pathOptions={{ color: casing, weight: 2, fillColor: color, fillOpacity: 1 }}
        />
      )}
    </>
  );
}

export function RouteOverlay(props: Props) {
  return (
    <>
      {WORLD_COPIES.map((offset) => (
        <RouteLayer key={offset} {...props} offset={offset} />
      ))}
    </>
  );
}

type PlannedRouteLayerProps = {
  state: RouteBriefingState | null;
  showRings?: boolean;
  onSelect?: (ordinal: number) => void;
  aircraft?: LatLngTuple | null;
};

export function PlannedRouteLayer({ state, showRings = true, onSelect, aircraft }: PlannedRouteLayerProps) {
  if (state === null || state.briefing === null) {
    return null;
  }

  return (
    <RouteOverlay
      briefing={state.briefing}
      airports={state.airports}
      insights={state.insights}
      runways={state.runways}
      selectedOrdinal={state.selectedOrdinal}
      onSelect={onSelect ?? state.select}
      showRings={showRings}
      aircraft={aircraft}
    />
  );
}

type PlannedEtopsRingsLayerProps = {
  state: RouteBriefingState | null;
  /** Left to the page when it marks the ETOPS airports itself. */
  marksAirports?: boolean;
};

export function PlannedEtopsRingsLayer({ state, marksAirports = true }: PlannedEtopsRingsLayerProps) {
  const briefing = state?.briefing ?? null;

  if (state === null || briefing === null) {
    return null;
  }

  return (
    <>
      {WORLD_COPIES.map((offset) => (
        <EtopsRings
          key={offset}
          briefing={briefing}
          airports={state.airports}
          offset={offset}
          marksAirports={marksAirports}
        />
      ))}
    </>
  );
}
