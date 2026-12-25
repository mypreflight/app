import React, { type Ref, useMemo } from "react";
import { twMerge } from "tailwind-merge";
import { DIAGRAM_FRAMES, type DiagramRunway, type DiagramSize } from "~/features/airport/model/airportDiagram.model";
import { airportDiagram } from "~/features/airport/model/calculation/airportDiagram.calculation";
import type { Coordinates } from "~/shared/models/coordinates";

type Props = {
  /** Undefined while the outline is still being read. */
  shape: Coordinates[] | null | undefined;
  runways: DiagramRunway[];
  size: DiagramSize;
  className?: string;
  ref?: Ref<HTMLSpanElement>;
};

export function AirportDiagramPlate({ shape, runways, size, className, ref }: Props) {
  const layers = useMemo(() => airportDiagram({ shape: shape ?? null, runways }, size), [shape, runways, size]);
  const frame = DIAGRAM_FRAMES[size];

  return (
    <span
      ref={ref}
      data-empty={layers === null && shape !== undefined ? true : undefined}
      className={twMerge(
        "airport-diagram flex shrink-0 items-center justify-center overflow-hidden border border-gray-200 dark:border-gray-800",
        className,
      )}
    >
      {layers && (
        <svg
          viewBox={`0 0 ${frame.width} ${frame.height}`}
          width={frame.width}
          height={frame.height}
          className="block h-auto max-w-full shrink-0"
          aria-hidden={true}
        >
          <path d={layers.field} className="airport-diagram-field" />
          <path d={layers.asphalt} className="airport-diagram-asphalt" />
          <path d={layers.concrete} className="airport-diagram-concrete" />
          <path d={layers.unpaved} className="airport-diagram-unpaved" />
          <path d={layers.paint} className="airport-diagram-paint" />
          <path d={layers.chevrons} className="airport-diagram-chevrons" />
          <path d={layers.centrelines} className="airport-diagram-centrelines" />
        </svg>
      )}
    </span>
  );
}
