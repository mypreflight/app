import L from "leaflet";
import { type ReactNode, useMemo, useState } from "react";
import { Marker, useMap, useMapEvents } from "react-leaflet";
import { AirportPaneLayer } from "~/features/flight/components/Map/Element/AirportPaneLayer";
import {
  TAXIWAY_NAMES_PANE,
  TAXIWAY_PAINT_PANE,
  TAXIWAYS_PANE,
} from "~/features/flight/components/Map/Element/airportPanes";
import { PrecisePolygon, PrecisePolyline } from "~/features/flight/components/Map/Element/PrecisePolyline";
import { useViewBounds } from "~/features/flight/components/Map/Element/useViewBounds";
import {
  labelsWithRoom,
  placeTaxiwayLabels,
  type ReservedName,
  type RunwayStrip,
} from "~/features/taxiway/model/calculation/taxiwayLabels.calculation";
import {
  type PlateText,
  plateText,
  withWingspanLimits,
} from "~/features/taxiway/model/calculation/taxiwayMarks.calculation";
import type { HoldingPoint, Taxiway, TaxiwayColor } from "~/features/taxiway/model/taxiway.model";
import { escapeHtml } from "~/shared/lib/escapeHtml";
import { metersPerPixel } from "~/shared/lib/mapScale";

type Props = {
  taxiways: Taxiway[];
  pavement: L.LatLngTuple[][] | null;
  holdingPoints: HoldingPoint[];
  runways: RunwayStrip[];
  ground: ReactNode;
  reserved: ReservedName[];
  showNames: boolean;
  showLimits: boolean;
  selectedRef: string | null;
  onSelect: (ref: string) => void;
};

const TAXIWAY_WIDTH_M = 23;
const CONNECTOR_WIDTH_M = 15;
const CASING_PX = 2;
const MIN_WIDTH_PX = 1.5;
const NAMES_ZOOM_THRESHOLD = 14;
const EVERY_NAME_ZOOM_THRESHOLD = 15;
const CENTERLINE_ZOOM_THRESHOLD = 14;
const CENTERLINE_WIDTH_M = 0.9;
const MAJOR_TAXIWAY_M = 400;
const STOP_NAME_ZOOM_THRESHOLD = 16;
const LIMITS_ZOOM_THRESHOLD = 16;

const LINE_COLORS: TaxiwayColor[] = ["yellow", "green", "red", "orange", "blue"];

function plateIcon({ ref, limit }: PlateText, color: TaxiwayColor, active: boolean) {
  const plateClass = `map-taxiway-plate map-taxiway-plate--${color}${active ? " map-taxiway-plate--active" : ""}`;
  return new L.DivIcon({
    html: `<div class="map-runway-anchor"><span class="${plateClass}">${escapeHtml(ref)}${limit === null ? "" : `<small>\u2194 ${escapeHtml(limit)}</small>`}</span></div>`,
    className: "map-marker",
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

export function TaxiwayLines({
  taxiways,
  pavement,
  holdingPoints,
  runways,
  ground,
  reserved,
  showNames,
  showLimits,
  selectedRef,
  onSelect,
}: Props) {
  const map = useMap();
  const view = useViewBounds();
  const [zoom, setZoom] = useState(map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });

  const { named, links } = useMemo(
    () => ({
      named: taxiways.filter(({ ref }) => ref !== null).map(({ path }) => path),
      links: taxiways.filter(({ ref }) => ref === null).map(({ path }) => path),
    }),
    [taxiways],
  );
  const centerlines = useMemo(
    () =>
      LINE_COLORS.map((color) => ({
        color,
        paths: taxiways.filter((taxiway) => (taxiway.color ?? "yellow") === color).map(({ path }) => path),
      })).filter(({ paths }) => paths.length > 0),
    [taxiways],
  );
  const selected = useMemo(
    () => taxiways.filter(({ ref }) => ref !== null && ref === selectedRef).map(({ path }) => path),
    [taxiways, selectedRef],
  );
  const scale = metersPerPixel(taxiways[0].path[0][0], zoom);
  const hasLimits = showLimits && zoom >= LIMITS_ZOOM_THRESHOLD;
  const lettered = useMemo(() => (hasLimits ? withWingspanLimits(taxiways) : taxiways), [hasLimits, taxiways]);
  const plates = useMemo(
    () => placeTaxiwayLabels(lettered, holdingPoints, runways, zoom, scale, zoom >= STOP_NAME_ZOOM_THRESHOLD, reserved),
    [lettered, holdingPoints, runways, reserved, scale, zoom],
  );
  const roomyPlates = useMemo(
    () =>
      labelsWithRoom(
        plates.filter(
          ({ length }) =>
            zoom >= EVERY_NAME_ZOOM_THRESHOLD || (zoom >= NAMES_ZOOM_THRESHOLD && length >= MAJOR_TAXIWAY_M),
        ),
        scale,
      ),
    [plates, scale, zoom],
  );
  const drawnPlates = useMemo(() => {
    const roomy = new Set(roomyPlates);
    const colorOf = (ref: string) => taxiways.find((taxiway) => taxiway.ref === ref)?.color ?? "yellow";
    return plates
      .map((plate) => ({ ...plate, text: plateText(plate.ref), isRoomy: roomy.has(plate) }))
      .filter(({ text, isRoomy }) => text.ref === selectedRef || isRoomy)
      .map(({ key, position, text }) => ({
        key,
        position,
        ref: text.ref,
        icon: plateIcon(text, colorOf(text.ref), text.ref === selectedRef),
      }));
  }, [plates, roomyPlates, taxiways, selectedRef]);
  const shownPlates = drawnPlates.filter(({ position }) => view.contains(position));
  const width = Math.max(MIN_WIDTH_PX, TAXIWAY_WIDTH_M / scale);
  const linkWidth = Math.max(1, CONNECTOR_WIDTH_M / scale);
  const strips = [
    { key: "link-casing", positions: links, className: "tw-casing", weight: linkWidth + CASING_PX },
    { key: "casing", positions: named, className: "tw-casing", weight: width + CASING_PX },
    { key: "link", positions: links, className: "tw-surface", weight: linkWidth },
    { key: "surface", positions: named, className: "tw-surface", weight: width },
  ];
  const layers = [
    ...(pavement === null ? strips : []),
    { key: "selected", positions: selected, className: "tw-surface--active", weight: width },
  ];

  return (
    <>
      {ground}
      <AirportPaneLayer pane={TAXIWAYS_PANE}>
        {pavement !== null && (
          <PrecisePolygon positions={pavement} className="tw-pavement" interactive={false} weight={1} />
        )}
        {layers.map(({ key, positions, className, weight }) => (
          <PrecisePolyline
            key={key}
            positions={positions}
            className={className}
            fill={false}
            interactive={false}
            pathOptions={{ weight }}
          />
        ))}
      </AirportPaneLayer>
      <AirportPaneLayer pane={TAXIWAY_PAINT_PANE}>
        {zoom >= CENTERLINE_ZOOM_THRESHOLD &&
          centerlines.map(({ color, paths }) => (
            <PrecisePolyline
              key={color}
              positions={paths}
              className={`tw-centerline tw-centerline--${color}`}
              fill={false}
              interactive={false}
              pathOptions={{ weight: Math.max(color === "yellow" ? 1 : 1.5, CENTERLINE_WIDTH_M / scale) }}
            />
          ))}
      </AirportPaneLayer>
      <AirportPaneLayer pane={TAXIWAY_NAMES_PANE}>
        {showNames &&
          shownPlates.map(({ key, ref, position, icon }) => (
            <Marker key={key} position={position} icon={icon} eventHandlers={{ click: () => onSelect(ref) }} />
          ))}
      </AirportPaneLayer>
    </>
  );
}
