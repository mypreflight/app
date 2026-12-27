import { useAirportGround } from "~/features/airport-map/hooks/useAirportGround";
import { GroundHandlingCard } from "~/features/flight/components/Briefing/GroundHandlingCard";
import { ArrivalStandCard } from "~/features/flight/components/Dashboard/Tracking/Card/ArrivalStandCard";
import { ClosedGroundCard } from "~/features/flight/components/Dashboard/Tracking/Card/ClosedGroundCard";
import { StatusCard } from "~/features/flight/components/Dashboard/Tracking/Card/StatusCard";
import { TaxiMap } from "~/features/flight/components/Dashboard/Tracking/Ground/TaxiMap";
import { MapViewLayout } from "~/features/flight/components/Dashboard/Tracking/View/MapViewLayout";
import type { TrackingPageProps } from "~/features/flight/components/Dashboard/Tracking/View/trackingPage";
import { useAssignArrivalStand } from "~/features/flight/hooks/useAssignArrivalStand";
import { useEndpointAssignments } from "~/features/flight/hooks/useEndpointAssignments";
import { useGroundPath } from "~/features/flight/hooks/useGroundPath";
import { useTrackedFlight } from "~/features/flight/hooks/useTrackedFlight";
import { resolveBlockTime } from "~/features/flight/model/calculation/blockEvents.calculation";
import { GroundHandlingService } from "~/features/flight/model/flight.model";
import { canChangeArrivalParkingPosition } from "~/features/flight/model/policy/flight.policy";

export function TaxiInView({ flight, now, isCurrent, notices }: TrackingPageProps) {
  const { diversion, groundHandling } = useTrackedFlight();
  const isDiverted = diversion !== null;
  const airport = diversion?.airport ?? flight.destinationAirport;
  const ground = useAirportGround(airport.id);
  const landed = flight.timesheet.actual?.arrivalTime ?? null;
  const path = useGroundPath(airport.location, landed);
  const assignStand = useAssignArrivalStand(flight.id);
  const assignments = useEndpointAssignments({
    airportId: flight.destinationAirport.id,
    runwayId: null,
    parkingPositionId: flight.arrivalParkingPositionId,
  });
  const canChangeStand = !isDiverted && canChangeArrivalParkingPosition(flight.status);
  const deboarding = groundHandling[GroundHandlingService.Deboarding];

  return (
    <MapViewLayout
      label="Taxi in briefing"
      map={
        <TaxiMap
          airport={airport}
          ground={ground}
          flight={flight}
          end="arrival"
          path={path}
          onSelectStand={canChangeStand ? (standId) => void assignStand(standId) : null}
        />
      }
    >
      {notices}
      <StatusCard
        title="Taxi in"
        reached={{ event: "Landed", moment: resolveBlockTime("arrivalTime", flight.timesheet) }}
        next={{ event: "On-block", moment: resolveBlockTime("onBlockTime", flight.timesheet) }}
        now={now}
        hasNextStep={isCurrent}
      />
      {!isDiverted && (
        <ArrivalStandCard flight={flight} assignments={assignments} canChange={canChangeStand} onAssign={assignStand} />
      )}
      {deboarding !== undefined && <GroundHandlingCard handling={deboarding} serviceType={flight.serviceType} />}
      <ClosedGroundCard airport={airport} />
    </MapViewLayout>
  );
}
