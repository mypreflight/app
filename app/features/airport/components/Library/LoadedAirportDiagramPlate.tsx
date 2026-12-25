import React from "react";
import { AirportDiagramPlate } from "~/features/airport/components/Library/AirportDiagramPlate";
import { useAirportOutline } from "~/features/airport/hooks/useAirportOutline";
import type { DiagramRunway, DiagramSize } from "~/features/airport/model/airportDiagram.model";

type Props = {
  airportId: string;
  runways: DiagramRunway[];
  size: DiagramSize;
  className?: string;
};

export function LoadedAirportDiagramPlate({ airportId, ...plate }: Props) {
  const { ref, shape } = useAirportOutline(airportId);

  return <AirportDiagramPlate {...plate} ref={ref} shape={shape} />;
}
