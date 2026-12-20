import type { Decorator } from "@storybook/react-vite";
import React from "react";
import { FlightStatus, GroundHandlingService } from "~/features/flight";
import { TrackedFlightContext } from "~/features/flight/hooks/useTrackedFlight";
import { serviceDuring } from "~/features/flight/model/calculation/groundHandling.calculation";
import type { Pilot } from "~/features/flight/model/flight.model";
import { RouteBriefingContext } from "~/features/route/hooks/useRouteBriefing";
import { natFlight, natRouteState, natTrackedFlight } from "../fixtures/briefing";
import { type GroundHandlingScenario, groundHandlingsFixture } from "../fixtures/groundHandling";

export type NatArgs = {
  status: FlightStatus;
  reports: number;
  groundHandling?: GroundHandlingScenario | null;
  captain?: Pilot | null;
};

export const NAT_STATUSES = [
  FlightStatus.CheckedIn,
  FlightStatus.BoardingStarted,
  FlightStatus.TaxiingOut,
  FlightStatus.InCruise,
  FlightStatus.TaxiingIn,
];

export const onNatFlight: Decorator = (Story, { args }) => {
  const {
    status = FlightStatus.InCruise,
    reports = 0,
    groundHandling = null,
    captain = null,
  } = args as Partial<NatArgs>;
  const flight = natFlight(status);
  if (captain !== null) {
    flight.pilot = captain;
  }
  const service = serviceDuring(status) ?? GroundHandlingService.Boarding;
  const tracked = {
    ...natTrackedFlight(flight),
    groundHandling: groundHandlingsFixture(groundHandling, service, flight.id),
  };

  return (
    <TrackedFlightContext.Provider value={tracked}>
      <RouteBriefingContext.Provider value={natRouteState(flight, reports)}>
        <Story />
      </RouteBriefingContext.Provider>
    </TrackedFlightContext.Provider>
  );
};
