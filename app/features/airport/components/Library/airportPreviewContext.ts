import { useOutletContext } from "react-router";
import type { AirportWeather } from "~/features/airport/hooks/useAirportWeather";
import type { Airport } from "~/features/airport/model/airport.model";
import type { RunwaysInUse } from "~/features/airport/model/atis.model";
import type { Wind } from "~/features/airport/model/wind.model";
import type { Gate } from "~/features/gate";
import type { Notam } from "~/features/notam";
import type { ParkingPosition } from "~/features/parking-position";
import type { Runway } from "~/features/runway";
import type { Terminal } from "~/features/terminal";

export type AirportPreviewContext = {
  airport: Airport;
  weather: AirportWeather;
  runways: Runway[];
  terminals: Terminal[];
  parkingPositions: ParkingPosition[];
  gates: Gate[];
  notams: Notam[] | null;
  isFiltered: boolean;
  clearFilter: () => void;
  wind: Wind | null;
  runwaysInUse: RunwaysInUse;
  atisLetter: string | null;
};

export function useAirportPreview(): AirportPreviewContext {
  return useOutletContext<AirportPreviewContext>();
}
