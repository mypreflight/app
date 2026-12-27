import { Button } from "flowbite-react";
import React, { type ReactNode } from "react";
import { twMerge } from "tailwind-merge";
import { gateLocationOptions, NoiseSensitivity, type ParkingPosition } from "~/features/parking-position";
import { StandIllustration } from "~/features/parking-position/components/StandIllustration";
import { maxWingspanText, standSummary } from "~/features/parking-position/model/calculation/standFacts.calculation";
import { standName } from "~/features/parking-position/model/mapper/standName.mapper";
import type { StandAircraft } from "~/features/parking-position/model/standAircraft.model";
import { LightingType, lightingTypeOptions, type Runway, SurfaceType, surfaceTypeOptions } from "~/features/runway";
import { RunwayThresholdIllustration } from "~/features/runway/components/RunwayThresholdIllustration";
import type { Terminal } from "~/features/terminal";
import { altitudeParts } from "~/shared/lib/altitude";
import type { EnumOption } from "~/shared/lib/buildEnumLookup";
import { formatPositionDdm } from "~/shared/lib/formatGeo";
import { formatDegrees } from "~/shared/lib/geo";
import { metresToFeet } from "~/shared/lib/units";
import { FIGURE_LABEL } from "~/shared/ui/Display/FigureLabel";
import { ChipFigure, ChipWord, StackedChip } from "~/shared/ui/Display/StackedChip";
import { TINTED_FIGURE, TINTED_MUTED, TINTED_TILE, TINTED_TITLE } from "~/shared/ui/Layout/tintedCardLayout";

const TILE = twMerge(TINTED_TILE, "gap-2.5 px-3 pt-2 pb-3");
const ILLUSTRATION = "h-32 w-24 shrink-0";
const FACTS = "grid grid-cols-2 gap-x-3 gap-y-2.5";
const NOTES = "flex min-w-0 flex-col gap-2 border-t border-gray-200 pt-2.5 dark:border-gray-800";
const CODE = "font-mono text-gray-700 dark:text-gray-300";

function labelOf(options: EnumOption[], value: string): string {
  return options.find((option) => option.value === value)?.label ?? value;
}

type Loadable<T> = { loading: true } | { loading: false; value: T | null };

type GroundTileProps<T> = {
  title: string;
  assigned: Loadable<T>;
  action: ReactNode;
  lock: string | null;
  children: (value: T) => ReactNode;
};

function GroundTile<T>({ title, assigned, action, lock, children }: GroundTileProps<T>) {
  return (
    <section className={TILE}>
      <header className="flex min-h-8 flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h3 className={TINTED_TITLE}>{title}</h3>
        {!assigned.loading && action}
      </header>
      {assigned.loading ? (
        <LoadingValue />
      ) : assigned.value === null ? (
        <PendingValue note={lock} />
      ) : (
        children(assigned.value)
      )}
    </section>
  );
}

type AssignedNameProps = {
  name: string;
  about: string;
};

/** The stand or the runway is what the tile is read for, so it leads in large type. */
function AssignedName({ name, about }: AssignedNameProps) {
  return (
    <div>
      <p className={twMerge(TINTED_FIGURE, "text-3xl/8 wrap-anywhere")}>{name}</p>
      <p className={TINTED_MUTED}>{about}</p>
    </div>
  );
}

type StandTileProps = {
  stand: Loadable<ParkingPosition>;
  terminal: Terminal | null;
  aircraft: StandAircraft;
  action: ReactNode;
  lock: string | null;
};

export function StandTile({ stand, terminal, aircraft, action, lock }: StandTileProps) {
  return (
    <GroundTile title="Parking stand" assigned={stand} action={action} lock={lock}>
      {(value) => <StandDetails stand={value} terminal={terminal} aircraft={aircraft} />}
    </GroundTile>
  );
}

type StandDetailsProps = {
  stand: ParkingPosition;
  terminal: Terminal | null;
  aircraft: StandAircraft;
};

function StandDetails({ stand, terminal, aircraft }: StandDetailsProps) {
  const { facts, services } = standSummary(stand);
  const place = [labelOf(gateLocationOptions, stand.location), terminal?.fullName ?? null, maxWingspanText(stand)]
    .filter((part): part is string => Boolean(part))
    .join(" · ");
  const notes = [stand.deicingDescription, terminal?.text ?? null].filter((note): note is string => Boolean(note));
  const noise = stand.noiseSensitivity === NoiseSensitivity.Yes;
  const operators = terminal?.operatorCodes ?? [];
  const position = stand.coordinates
    ? formatPositionDdm(stand.coordinates.latitude, stand.coordinates.longitude)
    : null;
  const located: Fact[] = [];

  if (operators.length > 0) {
    located.push({
      key: "operators",
      content: (
        <>
          Operators <span className={CODE}>{operators.join(" ")}</span>
        </>
      ),
    });
  }

  if (position !== null) {
    located.push({ key: "position", content: <span className={CODE}>{position.join(" ")}</span> });
  }

  return (
    <>
      <div className="flex items-center gap-4">
        <StandIllustration stand={stand} aircraft={aircraft} className={ILLUSTRATION} />
        <div className="flex min-w-0 flex-1 flex-col gap-2.5">
          <AssignedName name={standName(stand.name)} about={place} />
          <dl className={FACTS}>
            {facts.map(({ label, value }) => (
              <div key={label} className="flex min-w-0 flex-col">
                <dt className={FIGURE_LABEL}>{label}</dt>
                <dd className="order-first text-sm font-semibold leading-5 text-gray-900 dark:text-white">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      {(noise || services.length > 0 || notes.length > 0 || located.length > 0) && (
        <div className={NOTES}>
          {noise && <NoiseNote stand={stand} />}
          {services.length > 0 && <FactLine facts={services.map((service) => ({ key: service, content: service }))} />}
          {notes.map((note) => (
            <p key={note} className={TINTED_MUTED}>
              {note}
            </p>
          ))}
          {located.length > 0 && <FactLine facts={located} />}
        </div>
      )}
    </>
  );
}

type Fact = { key: string; content: ReactNode };

type FactLineProps = {
  facts: Fact[];
};

function FactLine({ facts }: FactLineProps) {
  return (
    <p className={TINTED_MUTED}>
      {facts.map(({ key, content }, index) => (
        <React.Fragment key={key}>
          {index > 0 && "\u00a0· "}
          <span className="whitespace-nowrap">{content}</span>
        </React.Fragment>
      ))}
    </p>
  );
}

type NoiseNoteProps = {
  stand: ParkingPosition;
};

function NoiseNote({ stand }: NoiseNoteProps) {
  const start = stand.noiseSensitivityStartTime;
  const end = stand.noiseSensitivityEndTime;
  const window = start && end ? `${start}–${end}` : null;

  return (
    <div className="flex items-center gap-2.5">
      <StackedChip
        tone="warning"
        top={<span>Noise</span>}
        spoken={window === null ? "Noise sensitive" : `Noise sensitive from ${start} to ${end} UTC`}
      >
        {window === null ? (
          <ChipWord>Sensitive</ChipWord>
        ) : (
          <>
            <ChipFigure>{window}</ChipFigure>
            <ChipWord>UTC</ChipWord>
          </>
        )}
      </StackedChip>
      {stand.noiseSensitivityText && <p className={twMerge(TINTED_MUTED, "min-w-0")}>{stand.noiseSensitivityText}</p>}
    </div>
  );
}

type RunwayTileProps = {
  title: string;
  assigned: Loadable<Runway>;
  chips: ReactNode;
  action: ReactNode;
  lock: string | null;
};

export function RunwayTile({ title, assigned, chips, action, lock }: RunwayTileProps) {
  return (
    <GroundTile title={title} assigned={assigned} action={action} lock={lock}>
      {(runway) => <RunwayDetails runway={runway} chips={chips} />}
    </GroundTile>
  );
}

function runwayCaption(runway: Runway): string {
  const surface =
    runway.surfaceType === SurfaceType.Unknown ? "Surface unknown" : labelOf(surfaceTypeOptions, runway.surfaceType);
  const lighting =
    runway.lightingType === LightingType.Unknown
      ? "lighting unknown"
      : labelOf(lightingTypeOptions, runway.lightingType).split(" — ")[0];

  return `${surface} · ${lighting}`;
}

type RunwayDetailsProps = {
  runway: Runway;
  chips: ReactNode;
};

function RunwayDetails({ runway, chips }: RunwayDetailsProps) {
  const displaced = runway.displace ?? 0;

  return (
    <>
      <div className="flex items-center gap-4">
        <RunwayThresholdIllustration runway={runway} className={ILLUSTRATION} />
        <div className="flex min-w-0 flex-1 flex-col gap-2.5">
          <AssignedName name={runway.designator} about={runwayCaption(runway)} />
          <dl className={FACTS}>
            <Stat label="Heading">
              <Figure value={formatDegrees(runway.magneticHeading)} unit="M" />
            </Stat>
            <Stat
              label="Length"
              note={
                displaced > 0 ? (
                  <>
                    <span className="font-mono">{displaced}</span> m displaced
                  </>
                ) : null
              }
            >
              <Figure value={runway.length.toLocaleString()} unit="m" />
            </Stat>
            {runway.width !== null && (
              <Stat label="Width">
                <Figure value={runway.width} unit="m" />
              </Stat>
            )}
            {runway.elevation !== null && (
              <Stat label="Elevation">
                <Figure value={altitudeParts(metresToFeet(runway.elevation), "feet").value} unit="ft" />
              </Stat>
            )}
          </dl>
        </div>
      </div>
      {chips !== null && (
        <div className="flex flex-wrap gap-1.5 border-t border-gray-200 pt-2.5 dark:border-gray-800">{chips}</div>
      )}
    </>
  );
}

type AssignButtonProps = {
  assigned: boolean;
  subject: string;
  onClick: () => void;
};

export function AssignButton({ assigned, subject, onClick }: AssignButtonProps) {
  const verb = assigned ? "Change" : "Set";

  return (
    <Button color="alternative" size="xs" onClick={onClick} aria-label={`${verb} ${subject}`}>
      {verb}
    </Button>
  );
}

type FigureProps = {
  value: string | number;
  unit: string;
};

function Figure({ value, unit }: FigureProps) {
  return (
    <span className="whitespace-nowrap">
      <span className={TINTED_FIGURE}>{value}</span>
      <span className="text-xs font-normal text-gray-500 dark:text-gray-400">{unit}</span>
    </span>
  );
}

type StatProps = {
  label: string;
  note?: ReactNode;
  children: ReactNode;
};

function Stat({ label, note = null, children }: StatProps) {
  return (
    <div className="flex min-w-0 flex-col">
      <dt className={FIGURE_LABEL}>{label}</dt>
      <dd className="order-first text-sm leading-5">{children}</dd>
      {note !== null && <dd className={FIGURE_LABEL}>{note}</dd>}
    </div>
  );
}

type PendingValueProps = {
  note: string | null;
};

function PendingValue({ note }: PendingValueProps) {
  return (
    <div className="flex items-center gap-3">
      <span
        aria-hidden={true}
        className="block h-9 w-16 shrink-0 rounded-md border border-dashed border-gray-300 dark:border-gray-600"
      />
      <span className="flex min-w-0 flex-col">
        <span className="text-base font-medium leading-6 text-gray-700 dark:text-gray-200">Not assigned</span>
        {note !== null && <span className={twMerge(TINTED_MUTED, "whitespace-nowrap")}>{note}</span>}
      </span>
    </div>
  );
}

function LoadingValue() {
  return (
    <span
      aria-hidden={true}
      className="block h-9 w-16 animate-pulse rounded-md bg-gray-100 motion-reduce:animate-none dark:bg-gray-800"
    />
  );
}
