import React, { useState } from "react";
import { LuLock, LuPlaneTakeoff, LuRadioTower } from "react-icons/lu";
import { useAuth } from "~/app-state/useAuth";
import type { Airport } from "~/features/airport/model/airport.model";
import { DebriefPartSwitch } from "~/features/debrief/components/DebriefPartSwitch";
import { DebriefPartView } from "~/features/debrief/components/DebriefPartView";
import { useFlightDebrief } from "~/features/debrief/hooks/useFlightDebrief";
import { DebriefPart } from "~/features/debrief/model/debrief.model";
import { canOpenDebrief, mayReadDebrief } from "~/features/debrief/model/policy/debrief.policy";
import { hasFlightEnded } from "~/features/flight/model/calculation/flight.calculation";
import type { Flight } from "~/features/flight/model/flight.model";
import { LoadFailedState } from "~/shared/ui/Display/LoadFailedState";
import { PanelEmptyState } from "~/shared/ui/Display/PanelEmptyState";
import { Container } from "~/shared/ui/Layout/Container";

type Props = {
  flight: Flight;
  diversionAirport: Airport | null;
};

export function DebriefView({ flight, diversionAirport }: Props) {
  const { user } = useAuth();
  const [chosen, setChosen] = useState<DebriefPart | null>(null);
  const departure = flight.departureAirport;
  const arrival = diversionAirport ?? flight.destinationAirport;
  const mayRead = mayReadDebrief(flight.pilot?.id ?? null, user);
  const isOpen = canOpenDebrief(flight);
  const { debrief, loadFailed, retry } = useFlightDebrief({
    flightId: flight.id,
    departureAirportId: departure.id,
    landingAirportId: arrival.id,
    isEnabled: mayRead && isOpen,
    isStillRecording: !hasFlightEnded(flight.status),
  });

  if (!mayRead) {
    return (
      <Container padding="spacious">
        <PanelEmptyState
          icon={LuLock}
          title="Only the captain can see this debrief"
          body="A takeoff and landing recording is private to the pilot who flew it."
        />
      </Container>
    );
  }

  if (!isOpen) {
    return (
      <Container padding="spacious">
        <PanelEmptyState
          icon={LuPlaneTakeoff}
          title="Nothing to debrief yet"
          body="Your takeoff shows here once you're airborne, and your landing once you're down."
        />
      </Container>
    );
  }

  if (loadFailed) {
    return (
      <Container padding="spacious">
        <LoadFailedState title="The debrief could not be loaded." onRetry={retry} />
      </Container>
    );
  }

  if (debrief === null) {
    return <div className="py-16 text-center text-gray-500 dark:text-gray-400">Loading…</div>;
  }

  const { takeoff, landing } = debrief;
  const hasLanded = (flight.timesheet.actual?.arrivalTime ?? null) !== null;
  const part = (chosen === DebriefPart.Takeoff ? takeoff : landing) ?? takeoff ?? landing;

  if (part === null) {
    return (
      <Container padding="spacious">
        <PanelEmptyState
          icon={LuRadioTower}
          title="No takeoff or landing recorded"
          body="The Transponder records them while it transmits a flight, from version 1.14.0."
        />
      </Container>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <DebriefPartSwitch
        options={[
          {
            part: DebriefPart.Takeoff,
            airport: departure.iataCode,
            runway: takeoff?.frame.runway?.designator ?? null,
            isRecorded: takeoff !== null,
            absence: "Not recorded",
          },
          {
            part: DebriefPart.Landing,
            airport: arrival.iataCode,
            runway: landing?.frame.runway?.designator ?? null,
            isRecorded: landing !== null,
            absence: hasLanded ? "Not recorded" : "Not flown yet",
          },
        ]}
        active={part.part}
        onChange={setChosen}
      />
      <DebriefPartView
        key={part.part}
        flight={flight}
        airport={part.part === DebriefPart.Takeoff ? departure : arrival}
        part={part}
      />
    </div>
  );
}
