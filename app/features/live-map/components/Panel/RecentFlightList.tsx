import { LivePanelHeading } from "~/features/live-map/components/Panel/LivePanelHeading";
import { RecentFlightRow } from "~/features/live-map/components/Panel/RecentFlightRow";
import type { RecentFlight } from "~/features/live-map/model/liveMap.model";

type Props = {
  flights: RecentFlight[];
};

export function RecentFlightList({ flights }: Props) {
  if (flights.length === 0) {
    return null;
  }

  const now = new Date();

  return (
    <section aria-label="Latest arrivals" className="pt-2">
      <LivePanelHeading>Latest arrivals</LivePanelHeading>
      <ul>
        {flights.map((flight) => (
          <li key={flight.id}>
            <RecentFlightRow flight={flight} now={now} />
          </li>
        ))}
      </ul>
    </section>
  );
}
