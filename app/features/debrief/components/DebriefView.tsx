import { Button } from "flowbite-react";
import React, { useState } from "react";
import type { IconType } from "react-icons";
import { LuLock, LuPlaneTakeoff, LuRadioTower, LuTriangleAlert } from "react-icons/lu";
import { useAuth } from "~/app-state/useAuth";
import type { Airport } from "~/features/airport/model/airport.model";
import { DebriefLoader } from "~/features/debrief/components/DebriefLoader";
import { DebriefPartSwitch } from "~/features/debrief/components/DebriefPartSwitch";
import { DebriefPartView } from "~/features/debrief/components/DebriefPartView";
import { useFlightDebrief } from "~/features/debrief/hooks/useFlightDebrief";
import { DebriefPart } from "~/features/debrief/model/debrief.model";
import { canOpenDebrief, mayReadDebrief } from "~/features/debrief/model/policy/debrief.policy";
import { hasFlightEnded } from "~/features/flight/model/calculation/flight.calculation";
import type { Flight } from "~/features/flight/model/flight.model";
import { TintedCard } from "~/shared/ui/Layout/TintedCard";
import { TINTED_MUTED } from "~/shared/ui/Layout/tintedCardLayout";

type MessageProps = {
  icon: IconType;
  title: string;
  body: string;
};

function DebriefMessage({ icon: Icon, title, body }: MessageProps) {
  return (
    <TintedCard title="Debrief">
      <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-gray-300 bg-white/40 px-6 py-10 text-center dark:border-gray-700 dark:bg-gray-900/40">
        <Icon aria-hidden={true} className="size-6 text-gray-500 dark:text-gray-400" />
        <p className="text-sm font-semibold text-gray-900 dark:text-white">{title}</p>
        <p className={TINTED_MUTED}>{body}</p>
      </div>
    </TintedCard>
  );
}

type LoadFailedProps = {
  onRetry: () => void;
};

function DebriefLoadFailed({ onRetry }: LoadFailedProps) {
  return (
    <TintedCard title="Debrief">
      <div
        role="alert"
        className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-gray-700 dark:text-gray-300"
      >
        <LuTriangleAlert aria-hidden={true} className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
        <p className="min-w-0 flex-1">The debrief could not be loaded.</p>
        <Button color="alternative" size="xs" onClick={onRetry}>
          Try again
        </Button>
      </div>
    </TintedCard>
  );
}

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
      <DebriefMessage
        icon={LuLock}
        title="Only the captain can see this debrief"
        body="A takeoff and landing recording is private to the pilot who flew it."
      />
    );
  }

  if (!isOpen) {
    return (
      <DebriefMessage
        icon={LuPlaneTakeoff}
        title="Nothing to debrief yet"
        body="Your takeoff shows here once you're airborne, and your landing once you're down."
      />
    );
  }

  if (loadFailed) {
    return <DebriefLoadFailed onRetry={retry} />;
  }

  if (debrief === null) {
    return <DebriefLoader />;
  }

  const { takeoff, landing } = debrief;
  const hasLanded = (flight.timesheet.actual?.arrivalTime ?? null) !== null;
  const part = (chosen === DebriefPart.Takeoff ? takeoff : landing) ?? takeoff ?? landing;

  if (part === null) {
    return (
      <DebriefMessage
        icon={LuRadioTower}
        title="No takeoff or landing recorded"
        body="The Transponder records them while it transmits a flight, from version 1.14.0."
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <DebriefPartView
        airport={part.part === DebriefPart.Takeoff ? departure : arrival}
        part={part}
        partSwitch={
          <DebriefPartSwitch
            options={[
              { part: DebriefPart.Takeoff, isRecorded: takeoff !== null, absence: "not recorded" },
              {
                part: DebriefPart.Landing,
                isRecorded: landing !== null,
                absence: hasLanded ? "not recorded" : "not flown yet",
              },
            ]}
            active={part.part}
            onChange={setChosen}
          />
        }
      />
    </div>
  );
}
