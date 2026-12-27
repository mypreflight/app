import { useCallback } from "react";
import { AirportNotamList, NotamsAge } from "~/features/airport/components/Briefing/AirportNotamsBrief";
import { type AirportNotams, NOTAMS_REFRESH_MS } from "~/features/airport/hooks/useAirportBriefings";
import { useAirportClosures } from "~/features/airport/hooks/useAirportClosures";
import type { Airport } from "~/features/airport/model/airport.model";
import type { Notam } from "~/features/notam/model/notam.model";
import { useApi } from "~/shared/api/useApi";
import { useRefreshed } from "~/shared/hooks/useRefreshed";
import type { Refreshed } from "~/shared/models/refreshed";
import { TintedCard } from "~/shared/ui/Layout/TintedCard";

type Props = {
  airport: Pick<Airport, "id" | "icaoCode" | "iataCode">;
};

function toAirportNotams(read: Refreshed<Notam[]>): AirportNotams {
  switch (read.status) {
    case "loading":
      return { status: "loading" };
    case "failed":
      return { status: "ready", notams: null };
    case "ready":
      return { status: "ready", notams: read.value };
  }
}

export function AirportNotamsCard({ airport }: Props) {
  const { airportService } = useApi();
  const read = useCallback(() => airportService.fetchNotams(airport.id), [airportService, airport.id]);
  const notams = useRefreshed(read, NOTAMS_REFRESH_MS);
  const closures = useAirportClosures(airport.id);

  return (
    <TintedCard title={`NOTAMs at ${airport.iataCode}`} className="@container">
      <NotamsAge closures={closures} />
      <AirportNotamList icaoCode={airport.icaoCode} notams={toAirportNotams(notams)} closures={closures} />
    </TintedCard>
  );
}
