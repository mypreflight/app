import React, { useId } from "react";
import { LuTriangleAlert } from "react-icons/lu";
import { twMerge } from "tailwind-merge";
import { CrewAvatar, EmptyCrewAvatar } from "~/features/flight/components/Crew/CrewAvatar";
import { crewRoster } from "~/features/flight/model/calculation/crewRoster.calculation";
import {
  CAPTAIN_ROLE,
  type CrewRoster,
  type FlightCrewState,
  RELIEF_PILOT_ROLE,
  type RosterEntry,
  type RosterPosition,
} from "~/features/flight/model/crewRoster.model";
import { FlightServiceType, type Pilot } from "~/features/flight/model/flight.model";
import { crewRoleLabel } from "~/features/flight/model/mapper/flight.mapper";
import { occupantsCount } from "~/features/flight/model/mapper/occupants.mapper";
import { UserName } from "~/features/user/components/UserName";
import { StatBlock } from "~/shared/ui/Display/StatBlock";
import { LoadingData } from "~/shared/ui/Table/LoadingStates/LoadingData";

const ATTENDANT_ROLE = "fa";
const TILE = "rounded-xl border border-gray-200/80 bg-white/80 px-3 py-2 dark:border-gray-800 dark:bg-gray-900/60";

type Props = {
  pilot: Pilot | null;
  serviceType: FlightServiceType;
  crew: FlightCrewState;
  passengers: number | null;
};

export function CrewList({ pilot, serviceType, crew, passengers }: Props) {
  if (crew.status === "loading") {
    return <LoadingData />;
  }

  if (crew.status === "failed") {
    return (
      <p role="alert" className="flex items-start gap-2 text-sm text-gray-500 dark:text-gray-400">
        <LuTriangleAlert aria-hidden={true} className="mt-0.5 size-4 shrink-0" />
        The crew could not be loaded. Close this panel and reload the page to try again.
      </p>
    );
  }

  const roster = crewRoster(pilot, crew.members);
  const showCabin = serviceType === FlightServiceType.Passenger || roster.cabinCount > 0;

  return (
    <div className="flex w-full min-w-[min(100%,24rem)] flex-col gap-5">
      <Headcount roster={roster} showCabin={showCabin} serviceType={serviceType} passengers={passengers} />
      <CrewSection title="Flight deck">
        <ul className="flex flex-col">
          {pilot === null && <AwaitingCommander />}
          {roster.flightDeckSeats.map((seat) => (
            <PersonRow key={seat.entry.id} entry={seat.entry} role={seat.role} tone="flight-deck" />
          ))}
        </ul>
      </CrewSection>
      {showCabin && (
        <CrewSection title="Cabin" ruled>
          {roster.cabin.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">None assigned</p>
          ) : (
            roster.cabin.map((position) =>
              position.role === ATTENDANT_ROLE ? (
                <Attendants key={position.role} position={position} />
              ) : (
                <ul key={position.role} className="flex flex-col">
                  {position.entries.map((entry) => (
                    <PersonRow key={entry.id} entry={entry} role={position.role} tone="cabin" />
                  ))}
                </ul>
              ),
            )
          )}
        </CrewSection>
      )}
    </div>
  );
}

type HeadcountProps = {
  roster: CrewRoster;
  showCabin: boolean;
  serviceType: FlightServiceType;
  passengers: number | null;
};

function Headcount({ roster, showCabin, serviceType, passengers }: HeadcountProps) {
  const crew = roster.flightDeckCount + roster.cabinCount;

  return (
    <div className="grid grid-cols-2 gap-2">
      <div className={TILE}>
        <StatBlock
          label="Crew"
          value={showCabin ? `${roster.flightDeckCount} + ${roster.cabinCount}` : roster.flightDeckCount}
          meta={showCabin ? "Flight deck + cabin" : "Flight deck"}
        />
      </div>
      <div className={TILE}>
        <StatBlock
          label="Souls on board"
          value={passengers === null ? "—" : crew + passengers}
          meta={passengers === null ? "No loadsheet yet" : occupantsCount(serviceType, passengers)}
        />
      </div>
    </div>
  );
}

type CrewSectionProps = {
  title: string;
  ruled?: boolean;
  children: React.ReactNode;
};

function CrewSection({ title, ruled = false, children }: CrewSectionProps) {
  const headingId = useId();

  return (
    <section
      aria-labelledby={headingId}
      className={twMerge("flex flex-col gap-2", ruled && "border-t border-gray-200 pt-4 dark:border-gray-800")}
    >
      <h3 id={headingId} className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
        {title}
      </h3>
      {children}
    </section>
  );
}

type PersonRowProps = {
  entry: RosterEntry;
  role: string;
  tone: "flight-deck" | "cabin";
};

function PersonRow({ entry, role, tone }: PersonRowProps) {
  return (
    <li className="flex min-w-0 items-center gap-3 py-1.5">
      <CrewAvatar name={entry.name} size="md" tone={tone} />
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-sm" title={entry.name}>
          <UserName user={entry} />
        </span>
        <span className="text-xs text-gray-500 dark:text-gray-400">{seatTitle(role, entry)}</span>
      </span>
    </li>
  );
}

function seatTitle(role: string, entry: RosterEntry): string {
  const title = crewRoleLabel(role);

  if (entry.inCommand) {
    return `${title} · In command`;
  }

  if (entry.relief && role !== RELIEF_PILOT_ROLE) {
    return `${title} · ${crewRoleLabel(RELIEF_PILOT_ROLE)}`;
  }

  return title;
}

function AwaitingCommander() {
  return (
    <li className="flex items-center gap-3 py-1.5">
      <EmptyCrewAvatar size="md" />
      <span className="flex flex-col">
        <span className="text-sm text-gray-700 dark:text-gray-300">Not checked in</span>
        <span className="text-xs text-gray-500 dark:text-gray-400">{crewRoleLabel(CAPTAIN_ROLE)}</span>
      </span>
    </li>
  );
}

type AttendantsProps = {
  position: RosterPosition;
};

function Attendants({ position }: AttendantsProps) {
  const headingId = useId();

  return (
    <div className="flex flex-col gap-1.5 pt-1">
      <p id={headingId} className="text-xs text-gray-500 dark:text-gray-400">
        Flight attendants <span className="font-mono tabular-nums">{position.entries.length}</span>
      </p>
      <ul aria-labelledby={headingId} className="grid grid-cols-1 gap-x-4 gap-y-1 min-[22rem]:grid-cols-2">
        {position.entries.map((entry) => (
          <li key={entry.id} className="flex min-w-0 items-center gap-2.5 py-0.5">
            <CrewAvatar name={entry.name} size="sm" tone="cabin" />
            <span className="min-w-0 truncate text-sm text-gray-700 dark:text-gray-300" title={entry.name}>
              {entry.name}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
