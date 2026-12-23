import L from "leaflet";
import { useEffect, useMemo, useRef } from "react";
import { MapContainer, useMap, useMapEvents } from "react-leaflet";
import type { Airport } from "~/features/airport/model/airport.model";
import { ChartRunways } from "~/features/airport-map/components/ChartRunways";
import { MapTopBar } from "~/features/flight/components/Map/Box/Overlay/MapTopBar";
import { AirportPaneLayer } from "~/features/flight/components/Map/Element/AirportPaneLayer";
import {
  GROUND_EDIT_PANE,
  GROUND_PANE,
  RUNWAYS_PANE,
  TERMINALS_PANE,
} from "~/features/flight/components/Map/Element/airportPanes";
import { MapResizeHandler } from "~/features/flight/components/Map/Element/MapResizeHandler";
import { MapTileLayer } from "~/features/flight/components/Map/Element/MapTileLayer";
import { MapWorldConstraint } from "~/features/flight/components/Map/Element/MapWorldConstraint";
import { TerminalPolygons } from "~/features/flight/components/Map/Element/TerminalPolygons";
import { GroundLayer } from "~/features/ground-detail/components/GroundLayer";
import { GroundMoveHandle } from "~/features/ground-detail/components/GroundMoveHandle";
import { toLatLngs } from "~/features/ground-detail/model/calculation/groundGeometry.calculation";
import { pickNearest } from "~/features/ground-detail/model/calculation/groundPick.calculation";
import { type GroundPosition, GroundSection } from "~/features/ground-detail/model/groundDetail.model";
import { type GroundItem, GroundShape } from "~/features/ground-detail/model/groundItem.model";
import type { Runway } from "~/features/runway";
import type { Terminal } from "~/features/terminal";
import { prefersReducedMotion } from "~/shared/lib/reducedMotion";
import { TransparentContainer } from "~/shared/ui/Layout/TransparentContainer";

type Props = {
  airport: Airport;
  runways: Runway[];
  terminals: Terminal[];
  items: GroundItem[];
  shown: GroundItem[];
  title: string;
  selected: GroundItem | null;
  lines: GroundPosition[][];
  focus: GroundItem | null;
  isLocked: boolean;
  onPick: (key: string) => void;
  onMove: (lines: GroundPosition[][]) => void;
};

const NO_DETAIL_EXTENT_METRES = 4000;
const PICK_TOLERANCE_PX = 14;
const FOCUS_MAX_ZOOM = 18;
const NO_RUNWAYS: string[] = [];
const FIT_PADDING: L.PointTuple = [48, 64];

const CONTEXT_SECTIONS = new Set([
  GroundSection.Taxiways,
  GroundSection.StandLines,
  GroundSection.Aprons,
  GroundSection.Buildings,
  GroundSection.JetBridges,
  GroundSection.Stopways,
]);

function initialBounds(airport: Airport, items: GroundItem[]): L.LatLngBounds {
  const taxiways = items.filter(({ section, imported }) => section === GroundSection.Taxiways && imported !== null);

  return taxiways.length === 0
    ? L.latLng(airport.location.latitude, airport.location.longitude).toBounds(NO_DETAIL_EXTENT_METRES)
    : L.latLngBounds(taxiways.flatMap(({ lines }) => lines.flatMap(toLatLngs)));
}

export function GroundDetailMap({
  airport,
  runways,
  terminals,
  items,
  shown,
  title,
  selected,
  lines,
  focus,
  isLocked,
  onPick,
  onMove,
}: Props) {
  const bounds = useRef(initialBounds(airport, items));
  const selectedKey = selected?.key ?? null;
  const drawn = useMemo(
    () => shown.filter(({ key, imported }) => key !== selectedKey && imported !== null),
    [shown, selectedKey],
  );
  const context = useMemo(() => {
    const drawnKeys = new Set(shown.map(({ key }) => key));
    return items.filter(
      ({ key, section, imported }) =>
        CONTEXT_SECTIONS.has(section) && imported !== null && key !== selectedKey && !drawnKeys.has(key),
    );
  }, [items, shown, selectedKey]);
  const moved = useMemo(() => (selected === null ? [] : [{ shape: selected.shape, lines }]), [selected, lines]);
  const origin = useMemo(
    () =>
      selected === null || selected.imported === null ? [] : [{ shape: selected.shape, lines: selected.imported }],
    [selected],
  );

  return (
    <TransparentContainer className="h-full shadow-none">
      <div className="relative h-full min-h-72 w-full">
        <MapContainer
          bounds={bounds.current}
          boundsOptions={{ padding: [24, 40] }}
          scrollWheelZoom={true}
          className="z-0 h-full w-full"
          zoomControl={false}
          attributionControl={false}
        >
          <MapTileLayer />
          <MapWorldConstraint />
          <AirportPaneLayer pane={GROUND_PANE}>
            <GroundLayer items={context} tone="context" />
          </AirportPaneLayer>
          <AirportPaneLayer pane={TERMINALS_PANE}>
            <TerminalPolygons terminals={terminals} />
          </AirportPaneLayer>
          <AirportPaneLayer pane={RUNWAYS_PANE}>
            <ChartRunways
              runways={runways}
              closedRunwayIds={NO_RUNWAYS}
              confirmedRunwayIds={NO_RUNWAYS}
              flightRunwayIds={NO_RUNWAYS}
              inUseRunwayIds={NO_RUNWAYS}
            />
          </AirportPaneLayer>
          <AirportPaneLayer pane={GROUND_EDIT_PANE}>
            <GroundLayer items={drawn} tone="active" />
            <GroundLayer items={origin} tone="origin" />
            <GroundLayer items={moved} tone="selected" />
          </AirportPaneLayer>
          {selected !== null && selected.imported !== null && (
            <GroundMoveHandle key={selected.key} label={selected.label} lines={lines} onMove={onMove} />
          )}
          <PickOnClick items={drawn} isLocked={isLocked} onPick={onPick} />
          <FlyToItem item={focus} />
          <MapResizeHandler />
        </MapContainer>

        <MapTopBar>
          <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">{title}</span>
        </MapTopBar>
      </div>
    </TransparentContainer>
  );
}

type PickOnClickProps = {
  items: GroundItem[];
  isLocked: boolean;
  onPick: (key: string) => void;
};

function PickOnClick({ items, isLocked, onPick }: PickOnClickProps) {
  const map = useMapEvents({
    click: ({ containerPoint }) => {
      if (isLocked) {
        return;
      }

      const candidates = items.map(({ key, shape, lines }) => ({
        key,
        isArea: shape === GroundShape.Area,
        lines: lines.map((line) => toLatLngs(line).map((point) => map.latLngToContainerPoint(point))),
      }));
      const picked = pickNearest(candidates, containerPoint, PICK_TOLERANCE_PX);

      if (picked !== null) {
        onPick(picked);
      }
    },
  });

  return null;
}

type FlyToItemProps = {
  item: GroundItem | null;
};

function FlyToItem({ item }: FlyToItemProps) {
  const map = useMap();

  useEffect(() => {
    if (item === null) {
      return;
    }

    const bounds = L.latLngBounds(item.lines.flatMap(toLatLngs));
    map.flyToBounds(bounds, {
      padding: FIT_PADDING,
      maxZoom: FOCUS_MAX_ZOOM,
      duration: 0.8,
      animate: !prefersReducedMotion(),
    });
  }, [item, map]);

  return null;
}
