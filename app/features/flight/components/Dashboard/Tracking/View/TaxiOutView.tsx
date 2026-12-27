import { useAirportGround } from "~/features/airport-map/hooks/useAirportGround";
import { AirportNotamsCard } from "~/features/flight/components/Dashboard/Tracking/Card/AirportNotamsCard";
import { DepartureRunwayCard } from "~/features/flight/components/Dashboard/Tracking/Card/DepartureRunwayCard";
import { StatusCard } from "~/features/flight/components/Dashboard/Tracking/Card/StatusCard";
import { TaxiMap } from "~/features/flight/components/Dashboard/Tracking/Ground/TaxiMap";
import { MapViewLayout } from "~/features/flight/components/Dashboard/Tracking/View/MapViewLayout";
import type { TrackingPageProps } from "~/features/flight/components/Dashboard/Tracking/View/trackingPage";
import { useGroundPath } from "~/features/flight/hooks/useGroundPath";
import { resolveBlockTime } from "~/features/flight/model/calculation/blockEvents.calculation";

export function TaxiOutView({ flight, now, isCurrent, notices }: TrackingPageProps) {
  const airport = flight.departureAirport;
  const ground = useAirportGround(airport.id);
  const offBlock = flight.timesheet.actual?.offBlockTime ?? null;
  const path = useGroundPath(airport.location, offBlock);

  return (
    <MapViewLayout
      label="Taxi out briefing"
      map={<TaxiMap airport={airport} ground={ground} flight={flight} end="departure" path={path} />}
    >
      {notices}
      <StatusCard
        title="Taxi out"
        reached={{ event: "Off-block", moment: resolveBlockTime("offBlockTime", flight.timesheet) }}
        next={{ event: "Takeoff", moment: resolveBlockTime("takeoffTime", flight.timesheet) }}
        now={now}
        hasNextStep={isCurrent}
      />
      <DepartureRunwayCard flight={flight} />
      <AirportNotamsCard airport={airport} />
    </MapViewLayout>
  );
}
