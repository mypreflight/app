import type { ReactNode } from "react";
import { twMerge } from "tailwind-merge";
import { Countdown, MomentNote } from "~/features/flight/components/Dashboard/Tracking/Card/MomentNote";
import { ZuluTime } from "~/features/flight/components/Dashboard/Tracking/Card/ZuluTime";
import type { ResolvedBlockTime } from "~/features/flight/model/blockEvents.model";
import { momentLabel } from "~/features/flight/model/mapper/momentWords.mapper";
import type { PlannedArrival, PlannedLanding } from "~/features/flight/model/plannedApproach.model";
import { ABSENT } from "~/features/route/model/routeFigures.model";
import { FigureLabel } from "~/shared/ui/Display/FigureLabel";
import { TINTED_FIGURE } from "~/shared/ui/Layout/tintedCardLayout";

type LeadProps = {
  label: string;
  value: ReactNode;
  note: ReactNode;
};

function Lead({ label, value, note }: LeadProps) {
  return (
    <div className="min-w-0">
      <FigureLabel>{label}</FigureLabel>
      <p
        className={twMerge(
          TINTED_FIGURE,
          "mt-1 text-3xl/none whitespace-nowrap @md/approach:text-4xl/none @5xl/approach:text-5xl/none",
        )}
      >
        {value}
      </p>
      <p className="mt-2 min-h-5 text-sm text-gray-600 dark:text-gray-300">{note}</p>
    </div>
  );
}

function ilsFigures({ announced, ils }: PlannedLanding): string | null {
  if (ils === null) {
    return null;
  }

  return [announced?.name === "ILS" ? null : "ILS", ils.frequency, ils.code].filter((each) => each !== null).join(" ");
}

function landingNote(landing: PlannedLanding): ReactNode {
  const figures = [landing.course, ilsFigures(landing)].filter(Boolean).join(" · ");
  const letter = landing.announced?.atisLetter;

  return (
    <>
      <span className="font-mono tabular-nums">{figures}</span>
      {letter && ` · ATIS ${letter}`}
    </>
  );
}

type Props = {
  /** Null while nobody can work it out, as for a flight without a plan. */
  topOfDescent: Date | null;
  /** Null when the plan files no arrival, as on a flight that goes direct to the airport. */
  arrival: PlannedArrival | null;
  landing: PlannedLanding | null;
  touchdown: ResolvedBlockTime;
  /** The airport is still being read, so nothing is said about the runway yet. */
  isReading: boolean;
  now: Date;
};

/** What a crew prepares an approach from: when the descent starts, the arrival, the approach and the landing. */
export function PlannedApproach({ topOfDescent, arrival, landing, touchdown, isReading, now }: Props) {
  return (
    <div className="@container/approach">
      <div className="grid grid-cols-[repeat(2,auto)] justify-start gap-x-8 gap-y-5 @3xl/approach:grid-cols-[repeat(4,auto)] @5xl/approach:gap-x-14">
        {topOfDescent !== null && (
          <Lead
            label="Top of descent"
            value={<ZuluTime at={topOfDescent} />}
            note={<Countdown at={topOfDescent} now={now} />}
          />
        )}
        {arrival !== null && (
          <Lead
            label="Arrival"
            value={arrival.star}
            note={
              arrival.from !== null && (
                <>
                  from <span className="font-mono">{arrival.from}</span>
                </>
              )
            }
          />
        )}
        {landing === null ? (
          <Lead label="Runway" value={ABSENT} note={isReading ? null : "No arrival runway assigned yet"} />
        ) : (
          <Lead
            label={landing.announced === null ? "Runway" : "Approach"}
            value={landing.announced === null ? landing.runway : `${landing.announced.name} ${landing.runway}`}
            note={landingNote(landing)}
          />
        )}
        <Lead
          label={momentLabel("Landing", touchdown)}
          value={<ZuluTime at={touchdown.time} />}
          note={<MomentNote moment={touchdown} now={now} />}
        />
      </div>
    </div>
  );
}
