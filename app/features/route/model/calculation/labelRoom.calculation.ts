import type { LatLngTuple } from "leaflet";
import type { LabelBox, NamedLabel, PlacedLabel } from "~/features/route/model/mapLabel.model";

const TILE_PX = 256;
const FIRST_ZOOM = 1;
const ZOOM_STEP = 0.5;

/** The flat map's zoom from which every label shows, whatever it covers. */
export const EVERY_LABEL_ZOOM = 11;

/** The room between two labels, so that they don't read as one. */
const GAP_X_PX = 14;
const GAP_Y_PX = 4;

export const LETTER_PX = 7.3;
export const LINE_PX = 15;

/** An airport's dot with its code under it. */
export const AIRPORT_BOX: LabelBox = { left: -24, right: 24, top: -10, bottom: 28 };
export const AIRCRAFT_BOX: LabelBox = { left: -20, right: 20, top: -20, bottom: 20 };

type FlatLabel = {
  box: LabelBox;
  x: number;
  y: number;
};

/** On the map at zoom 0, where the world is as wide as one tile. */
function flatten({ position: [latitude, longitude], box }: PlacedLabel): FlatLabel {
  const sine = Math.sin((latitude * Math.PI) / 180);

  return {
    box,
    x: TILE_PX * (longitude / 360 + 0.5),
    y: TILE_PX * (0.5 - Math.log((1 + sine) / (1 - sine)) / (4 * Math.PI)),
  };
}

function meet(a: FlatLabel, b: FlatLabel, scale: number): boolean {
  const apart = b.x - a.x;
  const x = (apart - TILE_PX * Math.round(apart / TILE_PX)) * scale;
  const y = (b.y - a.y) * scale;

  return (
    x + b.box.left < a.box.right + GAP_X_PX &&
    x + b.box.right > a.box.left - GAP_X_PX &&
    y + b.box.top < a.box.bottom + GAP_Y_PX &&
    y + b.box.bottom > a.box.top - GAP_Y_PX
  );
}

export function placedAll(positions: LatLngTuple[], box: LabelBox): PlacedLabel[] {
  return positions.map((position) => ({ position, box }));
}

/**
 * From which zoom of the flat map each label has room beside the marks and the labels before it. Labels only drift
 * apart as the map comes closer, so one that shows stays.
 */
export function labelZooms(labels: NamedLabel[], marks: PlacedLabel[]): Map<string, number> {
  const taken = marks.map(flatten);
  const zooms = new Map<string, number>();
  let waiting = labels.map((label) => ({ key: label.key, flat: flatten(label) }));

  for (let zoom = FIRST_ZOOM; zoom < EVERY_LABEL_ZOOM && waiting.length > 0; zoom += ZOOM_STEP) {
    const scale = 2 ** zoom;
    waiting = waiting.filter(({ key, flat }) => {
      if (taken.some((other) => meet(other, flat, scale))) return true;

      taken.push(flat);
      zooms.set(key, zoom);
      return false;
    });
  }

  return zooms;
}
