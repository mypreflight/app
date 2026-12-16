import { Modal, ModalBody, ModalHeader } from "flowbite-react";
import React, { type ReactNode } from "react";
import { HiX } from "react-icons/hi";
import { LuArrowRight } from "react-icons/lu";
import {
  type AirportListChange,
  type EtopsChange,
  type FlightPlanChanges,
  FlightPlanUpdateScope,
  type LoadsheetChange,
  type NumberChange,
  type PendingFlightPlanRevision,
  type TextChange,
} from "~/features/flight/model/flightPlanRevision.model";
import { FormattedIcaoTime } from "~/shared/ui/Date/FormattedIcaoTime";
import { FIGURE_LABEL } from "~/shared/ui/Display/FigureLabel";
import { ModalActions } from "~/shared/ui/Modal/ModalActions";

type Props = {
  flightNumber: string;
  revision: PendingFlightPlanRevision;
  onBehalfOfCaptain: boolean;
  pending: "accept" | "reject" | null;
  accept: () => void;
  reject: () => void;
  close: () => void;
};

const NONE = "None";

type MonoProps = {
  children: ReactNode;
};

function Mono({ children }: MonoProps) {
  return <span className="font-mono font-bold">{children}</span>;
}

function tons(value: number | null): string {
  return value === null ? NONE : `${value.toFixed(1)} t`;
}

function flightLevel(feet: number | null): string {
  return feet === null ? NONE : `FL${Math.round(feet / 100)}`;
}

function miles(value: number | null): string {
  return value === null ? NONE : `${value.toLocaleString("en-GB")} nm`;
}

function duration(minutes: number | null): string {
  if (minutes === null) {
    return NONE;
  }

  return `${Math.floor(minutes / 60)}h ${(minutes % 60).toString().padStart(2, "0")}m`;
}

function count(value: number | null): string {
  return value === null ? NONE : value.toString();
}

function airports(list: string[]): string {
  return list.length === 0 ? NONE : list.join(", ");
}

type BeforeAfterProps = {
  before: ReactNode;
  after: ReactNode;
};

function BeforeAfter({ before, after }: BeforeAfterProps) {
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-1.5 font-mono tabular-nums">
      <span className="text-gray-500 dark:text-gray-400">{before}</span>
      <LuArrowRight aria-hidden={true} className="size-3.5 shrink-0 self-center text-gray-400 dark:text-gray-500" />
      <span className="sr-only">to</span>
      <span className="font-bold text-gray-900 dark:text-white">{after}</span>
    </span>
  );
}

type RowProps = {
  label: string;
  children: ReactNode;
};

function Row({ label, children }: RowProps) {
  return (
    <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] items-baseline gap-x-3 py-1.5 sm:grid-cols-[9rem_minmax(0,1fr)]">
      <dt className={FIGURE_LABEL}>{label}</dt>
      <dd className="text-sm text-gray-900 dark:text-gray-100">{children}</dd>
    </div>
  );
}

type SectionProps = {
  title: string;
  children: ReactNode;
};

function Section({ title, children }: SectionProps) {
  return (
    <section className="flex flex-col gap-1 border-t border-gray-200 pt-3 first:border-t-0 first:pt-0 dark:border-gray-700">
      <h3 className="text-sm font-semibold text-gray-900 dark:text-white">{title}</h3>
      <dl className="flex flex-col">{children}</dl>
    </section>
  );
}

function textRow(label: string, change: TextChange | null) {
  return (
    change !== null && (
      <Row label={label}>
        <BeforeAfter before={change.before ?? NONE} after={change.after ?? NONE} />
      </Row>
    )
  );
}

type UnchangedProps = {
  children: ReactNode;
};

function Unchanged({ children }: UnchangedProps) {
  return <span className="font-mono tabular-nums text-gray-700 dark:text-gray-300">{children}</span>;
}

function numberRow(label: string, change: NumberChange | null, format: (value: number | null) => string) {
  return (
    change !== null && (
      <Row label={label}>
        {change.before === change.after ? (
          <Unchanged>{format(change.after)}</Unchanged>
        ) : (
          <BeforeAfter before={format(change.before)} after={format(change.after)} />
        )}
      </Row>
    )
  );
}

type RouteRowProps = {
  change: TextChange;
};

function RouteRow({ change }: RouteRowProps) {
  return (
    <Row label="Route">
      <span className="flex flex-col gap-1 font-mono text-xs/5 break-words">
        <span className="font-bold text-gray-900 dark:text-white">{change.after ?? NONE}</span>
        <span className="text-gray-500 dark:text-gray-400">
          <span className="font-sans">Was </span>
          {change.before ?? NONE}
        </span>
      </span>
    </Row>
  );
}

type AirportsNoteProps = {
  added: string[];
  removed: string[];
};

function AirportsNote({ added, removed }: AirportsNoteProps) {
  const parts = [
    added.length > 0 && `adds ${added.join(", ")}`,
    removed.length > 0 && `removes ${removed.join(", ")}`,
  ].filter(Boolean);

  return parts.length > 0 && <span className="block text-xs text-gray-500 dark:text-gray-400">{parts.join(", ")}</span>;
}

type AlternatesRowProps = {
  change: AirportListChange;
};

function AlternatesRow({ change }: AlternatesRowProps) {
  return (
    <Row label="Alternates">
      <BeforeAfter before={airports(change.before)} after={airports(change.after)} />
      <AirportsNote added={change.added} removed={change.removed} />
    </Row>
  );
}

type EtopsRowProps = {
  change: EtopsChange;
};

function EtopsRow({ change }: EtopsRowProps) {
  const state = (on: boolean) => (on ? "ETOPS" : "Not ETOPS");

  return (
    <Row label="ETOPS">
      {change.before === change.after ? (
        <span className="font-mono font-bold">{state(change.after)}</span>
      ) : (
        <BeforeAfter before={state(change.before)} after={state(change.after)} />
      )}
      <AirportsNote added={change.airportsAdded} removed={change.airportsRemoved} />
    </Row>
  );
}

type TimesSectionProps = {
  changes: FlightPlanChanges;
};

function TimesSection({ changes }: TimesSectionProps) {
  const times = changes.estimatedTimes;

  if (times === null) {
    return null;
  }

  const row = (label: string, key: keyof typeof times.after) => (
    <Row label={label}>
      <BeforeAfter
        before={<FormattedIcaoTime date={times.before[key]} />}
        after={<FormattedIcaoTime date={times.after[key]} />}
      />
    </Row>
  );

  return (
    <Section title="Estimated times">
      {row("Off-block", "offBlockTime")}
      {row("Takeoff", "takeoffTime")}
      {row("Landing", "arrivalTime")}
      {row("On-block", "onBlockTime")}
      <p className="pt-1 text-xs text-gray-500 dark:text-gray-400">The scheduled times stay as they are.</p>
    </Section>
  );
}

function hasAny(...values: unknown[]): boolean {
  return values.some((value) => value !== null);
}

type PlanSectionProps = {
  changes: FlightPlanChanges;
};

function PlanSection({ changes }: PlanSectionProps) {
  const { flightNumber, atcCallsign, route, cruiseAltitude, routeDistance, timeEnroute, tripFuel } = changes;
  const { departureRunway, arrivalRunway } = changes;

  if (
    !hasAny(
      flightNumber,
      atcCallsign,
      route,
      cruiseAltitude,
      routeDistance,
      timeEnroute,
      tripFuel,
      departureRunway,
      arrivalRunway,
    )
  ) {
    return null;
  }

  return (
    <Section title="Flight plan">
      {textRow("Flight number", flightNumber)}
      {textRow("ATC callsign", atcCallsign)}
      {route !== null && <RouteRow change={route} />}
      {numberRow("Cruise level", cruiseAltitude, flightLevel)}
      {numberRow("Distance", routeDistance, miles)}
      {numberRow("Time en route", timeEnroute, duration)}
      {numberRow("Trip fuel", tripFuel, tons)}
      {textRow("Departure runway", departureRunway)}
      {textRow("Arrival runway", arrivalRunway)}
    </Section>
  );
}

type AirportsSectionProps = {
  changes: FlightPlanChanges;
};

function AirportsSection({ changes }: AirportsSectionProps) {
  const { alternates, enrouteAlternate, etops } = changes;

  if (!hasAny(alternates, enrouteAlternate, etops)) {
    return null;
  }

  return (
    <Section title="Airports">
      {alternates !== null && <AlternatesRow change={alternates} />}
      {textRow("En-route alternate", enrouteAlternate)}
      {etops !== null && <EtopsRow change={etops} />}
      <p className="pt-1 text-xs text-gray-500 dark:text-gray-400">
        Weather is watched for the airports the plan adds and no longer for the ones it removes.
      </p>
    </Section>
  );
}

type LoadsheetNotesProps = {
  change: LoadsheetChange;
};

function LoadsheetNotes({ change }: LoadsheetNotesProps) {
  const notes: ReactNode[] = [];

  if (!change.applies) {
    notes.push(
      <>
        Boarding has finished, so the loadsheet stays at revision <Mono>{change.currentRevision}</Mono>.
      </>,
    );
  } else {
    if (change.cappedAtSeats && change.seats !== null) {
      notes.push(
        <>
          SimBrief plans <Mono>{change.plannedPassengers}</Mono> passengers and the cabin has{" "}
          <Mono>{change.seats}</Mono> seats, so the loadsheet carries <Mono>{change.seats}</Mono> with SimBrief's
          weights.
        </>,
      );
    }

    if (change.replacesOperationsRevision && change.currentRevision !== null) {
      notes.push(
        <>
          Replaces Operations' loadsheet revision <Mono>{change.currentRevision}</Mono>.
        </>,
      );
    }

    if (change.redrawsPassengerList) {
      notes.push("The passenger list is drawn again.");
    }

    if (change.redrawsCargoManifest) {
      notes.push("The cargo manifest and the NOTOC are drawn again.");
    }
  }

  return (
    notes.length > 0 && (
      <ul className="flex flex-col gap-1 pt-1 text-xs text-gray-600 dark:text-gray-300">
        {notes.map((note, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: the notes never reorder
          <li key={index}>{note}</li>
        ))}
      </ul>
    )
  );
}

type LoadsheetSectionProps = {
  change: LoadsheetChange;
};

function LoadsheetSection({ change }: LoadsheetSectionProps) {
  const title =
    change.applies && change.nextRevision !== null
      ? `Loadsheet, revision ${change.currentRevision ?? 0} to ${change.nextRevision}`
      : "Loadsheet";

  return (
    <Section title={title}>
      {numberRow("Passengers", change.passengers, count)}
      {numberRow("Cargo", change.cargo, tons)}
      {numberRow("Payload", change.payload, tons)}
      {numberRow("Zero fuel weight", change.zeroFuelWeight, tons)}
      {numberRow("Block fuel", change.blockFuel, tons)}
      <LoadsheetNotes change={change} />
    </Section>
  );
}

function Lead({ flightNumber, revision, onBehalfOfCaptain }: Omit<Props, "pending" | "accept" | "reject" | "close">) {
  const planOnly = revision.scope === FlightPlanUpdateScope.PlanOnly;

  return (
    <div className="flex flex-col gap-2">
      <p>
        SimBrief has a newer plan for <Mono>{flightNumber}</Mono>: release <Mono>{revision.release ?? "?"}</Mono>
        {revision.basedOnRelease !== null && (
          <>
            , replacing release <Mono>{revision.basedOnRelease}</Mono>
          </>
        )}
        . Accept it to update the flight, or reject it to keep the plan it has.
      </p>
      {planOnly && (
        <p>Boarding has finished, so accepting updates the route, airports and ETOPS. The load stays as it is.</p>
      )}
      {onBehalfOfCaptain && <p>You decide on the captain's behalf. They see that Operations confirmed it.</p>}
    </div>
  );
}

export function FlightPlanRevisionModal({
  flightNumber,
  revision,
  onBehalfOfCaptain,
  pending,
  accept,
  reject,
  close,
}: Props) {
  const { changes, acceptRefusal } = revision;

  return (
    <Modal size="xl" className="text-gray-800 dark:text-white" show onClose={close}>
      <ModalHeader>New F-PLN revision</ModalHeader>
      <ModalBody>
        <div className="flex flex-col gap-5 text-sm text-gray-900 dark:text-gray-100">
          <Lead flightNumber={flightNumber} revision={revision} onBehalfOfCaptain={onBehalfOfCaptain} />

          <div className="flex flex-col gap-3 rounded-xl border border-gray-200 px-4 py-3 dark:border-gray-700">
            <TimesSection changes={changes} />
            <PlanSection changes={changes} />
            <AirportsSection changes={changes} />
            {changes.loadsheet !== null && <LoadsheetSection change={changes.loadsheet} />}
          </div>

          {acceptRefusal !== null && (
            <p className="rounded-lg bg-red-100 px-3 py-2 text-red-700 dark:bg-red-900/40 dark:text-red-300">
              {acceptRefusal}
            </p>
          )}
        </div>
      </ModalBody>
      <ModalActions
        cancel={{ label: "Not now", onClick: close }}
        secondary={{ label: "Reject", icon: HiX, onClick: reject }}
        confirm={{ label: "Accept", onClick: accept, disabled: acceptRefusal !== null }}
        pending={pending !== null}
        pendingLabel={pending === "reject" ? "Rejecting…" : "Accepting…"}
      />
    </Modal>
  );
}
