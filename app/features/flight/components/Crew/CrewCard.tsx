import React, { useState } from "react";
import { LuChevronRight, LuTriangleAlert } from "react-icons/lu";
import { Link } from "react-router";
import { twMerge } from "tailwind-merge";
import { BriefingDocumentDrawer } from "~/features/flight/components/Briefing/BriefingDocumentDrawer";
import { OPENED_FROM_BRIEFING } from "~/features/flight/components/Briefing/BriefingDocumentLink";
import { CrewAvatar, type CrewAvatarTone, EmptyCrewAvatar } from "~/features/flight/components/Crew/CrewAvatar";
import { CrewIllustration } from "~/features/flight/components/Crew/CrewIllustration";
import { CREW_PANEL, CrewList } from "~/features/flight/components/Crew/CrewList";
import { useFlightCrew } from "~/features/flight/hooks/useFlightCrew";
import { BriefingDocument } from "~/features/flight/model/briefingPhase.model";
import { crewRoster, rosterEntries } from "~/features/flight/model/calculation/crewRoster.calculation";
import { CAPTAIN_ROLE, type FlightCrewState, type RosterEntry } from "~/features/flight/model/crewRoster.model";
import { type Flight, FlightServiceType, type Pilot } from "~/features/flight/model/flight.model";
import { crewRoleLabel } from "~/features/flight/model/mapper/flight.mapper";
import { UserName } from "~/features/user/components/UserName";
import { Container } from "~/shared/ui/Layout/Container";

const FACES = 4;
const PURSER_ROLE = "pu";
const MUTED = "text-xs text-gray-600 dark:text-gray-400";
const FIGURE = "font-mono font-bold tabular-nums text-gray-900 dark:text-white";
const OPENER =
  "ms-auto inline-flex shrink-0 cursor-pointer items-center gap-1 text-xs font-bold uppercase tracking-wider text-indigo-700 after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-indigo-500 dark:text-indigo-300";

type FlightCrew = Pick<Flight, "id" | "pilot" | "serviceType">;

export function BriefingCrewCard({ flight, href }: { flight: FlightCrew; href: string }) {
  const crew = useFlightCrew(flight.id);

  return (
    <CrewCard pilot={flight.pilot} serviceType={flight.serviceType} crew={crew} opener={<CrewListLink href={href} />} />
  );
}

type FlightCrewCardProps = {
  flight: FlightCrew;
  passengers: number | null;
  className?: string;
};

export function FlightCrewCard({ flight, passengers, className }: FlightCrewCardProps) {
  const crew = useFlightCrew(flight.id);
  const [open, setOpen] = useState(false);

  return (
    <>
      <CrewCard
        pilot={flight.pilot}
        serviceType={flight.serviceType}
        crew={crew}
        className={className}
        opener={<CrewListButton onClick={() => setOpen(true)} />}
      />
      {open && (
        <BriefingDocumentDrawer title="Crew" width="content" className={CREW_PANEL} onClose={() => setOpen(false)}>
          <CrewList pilot={flight.pilot} serviceType={flight.serviceType} crew={crew} passengers={passengers} />
        </BriefingDocumentDrawer>
      )}
    </>
  );
}

export function CrewListLink({ href }: { href: string }) {
  return (
    <Link to={href} state={OPENED_FROM_BRIEFING} id={`briefing-document-${BriefingDocument.Crew}`} className={OPENER}>
      Crew list
      <LuChevronRight aria-hidden={true} className="size-3.5" />
    </Link>
  );
}

export function CrewListButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={OPENER}>
      Crew list
      <LuChevronRight aria-hidden={true} className="size-3.5" />
    </button>
  );
}

type Props = {
  pilot: Pilot | null;
  serviceType: FlightServiceType;
  crew: FlightCrewState;
  opener: React.ReactNode;
  className?: string;
};

export function CrewCard({ pilot, serviceType, crew, opener, className }: Props) {
  const roster = crew.status === "ready" ? crewRoster(pilot, crew.members) : null;

  return (
    <Container
      padding="spacious"
      className={twMerge(
        "@container/crew relative gap-4 bg-linear-160 from-white to-indigo-50/70 transition-colors hover:border-gray-300 dark:from-gray-900 dark:to-indigo-950/40 dark:hover:border-gray-700",
        className,
      )}
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Crew</h2>
        {roster !== null && (
          <span className={MUTED}>
            <span className={FIGURE}>{roster.flightDeckCount + roster.cabinCount}</span> on board
          </span>
        )}
      </div>

      {crew.status === "loading" && <CrewCardLoading />}
      {crew.status === "failed" && (
        <p role="alert" className="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-400">
          <LuTriangleAlert aria-hidden={true} className="mt-0.5 size-4 shrink-0" />
          The crew could not be loaded. Reload the page to try again.
        </p>
      )}

      {roster !== null && (
        <CrewFaces
          commander={roster.flightDeckSeats.find((seat) => seat.entry.inCommand)?.entry ?? null}
          flightDeck={roster.flightDeckSeats.filter((seat) => !seat.entry.inCommand).map((seat) => seat.entry)}
          flightDeckCount={roster.flightDeckCount}
          cabin={rosterEntries(roster.cabin)}
          purser={roster.cabin.find((position) => position.role === PURSER_ROLE)?.entries[0] ?? null}
          showCabin={serviceType === FlightServiceType.Passenger || roster.cabinCount > 0}
          opener={opener}
        />
      )}
    </Container>
  );
}

type FacesProps = {
  commander: RosterEntry | null;
  flightDeck: RosterEntry[];
  flightDeckCount: number;
  cabin: RosterEntry[];
  purser: RosterEntry | null;
  showCabin: boolean;
  opener: React.ReactNode;
};

function CrewFaces({ commander, flightDeck, flightDeckCount, cabin, purser, showCabin, opener }: FacesProps) {
  return (
    <>
      <div
        className={twMerge(
          "relative",
          commander !== null &&
            "@[20rem]/crew:flex @[20rem]/crew:min-h-17 @[20rem]/crew:items-center @[20rem]/crew:pe-26",
        )}
      >
        <Commander entry={commander} />
        {commander !== null && (
          <CrewIllustration
            firstOfficer={flightDeck.length > 0}
            cabin={showCabin && cabin.length > 0}
            className="pointer-events-none absolute end-0 bottom-0 hidden h-15 @[20rem]/crew:block"
          />
        )}
      </div>
      <div className="@container">
        <div className={twMerge("grid grid-cols-1 gap-3", showCabin && "@2xs:grid-cols-2")}>
          <FaceGroup
            label="flight deck"
            count={flightDeckCount}
            entries={flightDeck}
            tone="flight-deck"
            empty={commander === null ? "None assigned" : "Captain only"}
          />
          {showCabin && (
            <FaceGroup label="cabin" count={cabin.length} entries={cabin} tone="cabin" empty="None assigned" />
          )}
        </div>
      </div>
      <div className="flex min-w-0 items-center justify-between gap-3 border-t border-gray-200 pt-3 dark:border-gray-800">
        {purser !== null && (
          <span className={twMerge(MUTED, "min-w-0 truncate")}>
            {crewRoleLabel(PURSER_ROLE)}{" "}
            <span className="font-semibold text-gray-900 dark:text-white">{purser.name}</span>
          </span>
        )}
        {opener}
      </div>
    </>
  );
}

function Commander({ entry }: { entry: RosterEntry | null }) {
  const captain = crewRoleLabel(CAPTAIN_ROLE);

  return (
    <div className="flex min-w-0 items-center gap-3.5">
      {entry === null ? (
        <EmptyCrewAvatar size="lg" />
      ) : (
        <CrewAvatar
          name={entry.name}
          size="lg"
          tone="flight-deck"
          className="ring-1 ring-indigo-200 ring-offset-3 ring-offset-white dark:ring-indigo-800 dark:ring-offset-gray-900"
        />
      )}
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="line-clamp-3 text-base wrap-anywhere text-gray-900 dark:text-white">
          {entry === null ? "Not checked in" : <UserName user={entry} />}
        </span>
        <span className={MUTED}>{entry === null ? captain : `${captain} · In command`}</span>
      </div>
    </div>
  );
}

type FaceGroupProps = {
  label: string;
  count: number;
  entries: RosterEntry[];
  tone: CrewAvatarTone;
  empty: string;
};

function FaceGroup({ label, count, entries, tone, empty }: FaceGroupProps) {
  const shown = entries.length > FACES ? entries.slice(0, FACES - 1) : entries;
  const more = entries.length - shown.length;

  return (
    <div className="flex min-w-0 flex-col gap-2 rounded-xl border border-gray-200/80 bg-white/80 p-3 dark:border-gray-800 dark:bg-gray-900/60">
      {entries.length === 0 ? (
        <span className={twMerge(MUTED, "flex h-7 items-center")}>{empty}</span>
      ) : (
        <span className="flex h-7 items-center">
          {shown.map((entry, index) => (
            <CrewAvatar
              key={entry.id}
              name={entry.name}
              size="sm"
              tone={tone}
              className={twMerge("ring-2 ring-white dark:ring-gray-900", index > 0 && "-ms-1")}
            />
          ))}
          {more > 0 && (
            <span
              aria-hidden={true}
              className="-ms-1 inline-flex h-7 items-center rounded-full bg-gray-100 px-2 font-mono text-xs font-bold text-gray-700 ring-2 ring-white dark:bg-gray-700 dark:text-gray-100 dark:ring-gray-900"
            >
              +{more}
            </span>
          )}
        </span>
      )}
      <span className={MUTED}>
        <span className={FIGURE}>{count}</span> {label}
      </span>
    </div>
  );
}

const SKELETON = "animate-pulse rounded bg-gray-100 motion-reduce:animate-none dark:bg-gray-800";

function CrewCardLoading() {
  return (
    <div role="status" aria-busy={true} className="flex flex-col gap-4">
      <span className="sr-only">Loading crew</span>
      <div className="flex items-center gap-3.5">
        <div className={twMerge(SKELETON, "size-14 rounded-full")} />
        <div className="flex flex-1 flex-col gap-2">
          <div className={twMerge(SKELETON, "h-3.5 w-1/2")} />
          <div className={twMerge(SKELETON, "h-3 w-1/3")} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className={twMerge(SKELETON, "h-20 rounded-xl")} />
        <div className={twMerge(SKELETON, "h-20 rounded-xl")} />
      </div>
    </div>
  );
}
