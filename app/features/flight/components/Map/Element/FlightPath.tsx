import { useThemeMode } from "flowbite-react";
import { useMemo } from "react";
import { Polyline } from "react-leaflet";
import { buildColoredSegments } from "~/features/flight/model/calculation/flightPathSegments.calculation";
import type { FlightPathElement } from "~/features/flight/model/flight.model";
import { casingColor } from "~/features/route/model/mapper/chartColors.mapper";
import { FLOWN_PATH, LINE_CASING_OPACITY } from "~/features/route/model/routeStyle.model";
import { shiftPath, WORLD_COPIES } from "~/shared/lib/worldCopies";

type Props = {
  path: FlightPathElement[];
};

export function FlightPath({ path }: Props) {
  const casing = casingColor(useThemeMode().computedMode);
  const segments = useMemo(() => buildColoredSegments(path), [path]);

  return (
    <>
      {WORLD_COPIES.map((offset) => (
        <Polyline
          key={offset}
          positions={segments.map(({ positions }) => shiftPath(positions, offset))}
          interactive={false}
          pathOptions={{ color: casing, weight: FLOWN_PATH.casing, opacity: LINE_CASING_OPACITY }}
        />
      ))}
      {WORLD_COPIES.map((offset) =>
        segments.map((segment) => (
          <Polyline
            key={`${offset}-${segment.id}`}
            positions={shiftPath(segment.positions, offset)}
            pathOptions={{ color: segment.color, weight: FLOWN_PATH.width }}
          />
        )),
      )}
    </>
  );
}
