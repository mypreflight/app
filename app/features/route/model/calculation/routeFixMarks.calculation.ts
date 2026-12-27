import type { LatLngTuple } from "leaflet";
import { translateEtopsPointKindShort } from "~/features/route/i18n";
import { isEqualTimePoint, isTopOfClimbOrDescent } from "~/features/route/model/calculation/fixName.calculation";
import {
  AIRCRAFT_BOX,
  AIRPORT_BOX,
  EVERY_LABEL_ZOOM,
  LETTER_PX,
  LINE_PX,
  labelZooms,
  placedAll,
} from "~/features/route/model/calculation/labelRoom.calculation";
import { ringLabelMarks } from "~/features/route/model/calculation/ringArcs.calculation";
import type { EtopsRing, EtopsRingLabel } from "~/features/route/model/etopsRings.model";
import type { LabelBox } from "~/features/route/model/mapLabel.model";
import { fixName, pseudoFixName } from "~/features/route/model/mapper/fixName.mapper";
import type { EtopsPlan, EtopsPoint } from "~/features/route/model/route.model";
import type { RouteFixMark } from "~/features/route/model/routeFixMarks.model";
import type { FixInsight } from "~/features/route/model/routeInsights.model";

function navlogMark({ fix }: FixInsight, index: number, insights: FixInsight[]): RouteFixMark {
  return {
    key: `fix-${fix.ordinal}`,
    ordinal: fix.ordinal,
    ident: fix.ident,
    name: fixName(fix.ident),
    etops: isEqualTimePoint(fix.ident),
    isAirport: index === 0 || index === insights.length - 1,
    position: [fix.latitude, fix.longitude],
    namedFrom: EVERY_LABEL_ZOOM,
  };
}

function etopsMark(point: EtopsPoint): RouteFixMark {
  return {
    key: `etops-${point.kind}-${point.ordinal}`,
    ordinal: null,
    ident: null,
    name: pseudoFixName(translateEtopsPointKindShort(point.kind)),
    etops: true,
    isAirport: false,
    position: [point.position.latitude, point.position.longitude],
    namedFrom: EVERY_LABEL_ZOOM,
  };
}

function nameBox({ name, etops }: RouteFixMark): LabelBox {
  const [top, bottom] = etops ? [2, 2 + LINE_PX] : [-2 - LINE_PX, -2];

  return { left: 5, right: 5 + name.length * LETTER_PX, top, bottom };
}

function importance({ etops, ident }: RouteFixMark): number {
  if (etops) return 0;

  return ident !== null && isTopOfClimbOrDescent(ident) ? 1 : 2;
}

/** The waypoints of a route with, for each, how close the map has to be before its name has room. */
export function routeFixMarks(
  insights: FixInsight[],
  plan: EtopsPlan | null,
  rings: EtopsRing[],
  ringNames: EtopsRingLabel[],
  aircraft: LatLngTuple | null,
): RouteFixMark[] {
  const marks = [...insights.map(navlogMark), ...(plan?.points ?? []).map(etopsMark)];
  const ends = marks.filter(({ isAirport }) => isAirport).map(({ position }) => position);
  const zooms = labelZooms(
    marks
      .filter(({ isAirport }) => !isAirport)
      .sort((a, b) => importance(a) - importance(b))
      .map((mark) => ({ key: mark.key, position: mark.position, box: nameBox(mark) })),
    [
      ...placedAll([...ends, ...rings.map(({ centre }) => centre)], AIRPORT_BOX),
      ...placedAll(aircraft === null ? [] : [aircraft], AIRCRAFT_BOX),
      ...ringLabelMarks(ringNames),
    ],
  );

  return marks.map((mark) => ({ ...mark, namedFrom: zooms.get(mark.key) ?? EVERY_LABEL_ZOOM }));
}
