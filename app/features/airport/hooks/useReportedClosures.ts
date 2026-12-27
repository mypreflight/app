import { useMemo } from "react";
import { useAirportClosures } from "~/features/airport/hooks/useAirportClosures";
import { useCurrentAtis } from "~/features/airport/hooks/useCurrentAtis";
import type { ReportedClosures } from "~/features/airport/model/closure.model";
import { toReportedClosures } from "~/features/airport/model/mapper/reportedClosures.mapper";

/** Everything closed at an airport, for a map whose page reads neither its ATIS nor its NOTAMs. */
export function useReportedClosures(airportId: string): ReportedClosures {
  const notams = useAirportClosures(airportId);
  const atis = useCurrentAtis(airportId, null);

  return useMemo(() => toReportedClosures(atis, notams), [atis, notams]);
}
