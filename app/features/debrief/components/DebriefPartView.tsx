import React, { type ReactNode, useState } from "react";
import { LuMapPinOff, LuTimer } from "react-icons/lu";
import { twMerge } from "tailwind-merge";
import type { Airport } from "~/features/airport/model/airport.model";
import { DebriefFigure } from "~/features/debrief/components/Section/DebriefFigure";
import { LandingSections } from "~/features/debrief/components/Section/LandingSections";
import { TakeoffSections } from "~/features/debrief/components/Section/TakeoffSections";
import { DebriefPart, type LandingDebrief, type TakeoffDebrief } from "~/features/debrief/model/debrief.model";
import {
  describeBank,
  describeCaveat,
  figure,
  formatAngle,
  formatKnots,
  formatMoment,
} from "~/features/debrief/model/mapper/debriefFigures.mapper";
import { NoticePanel } from "~/features/flight/components/Dashboard/Tracking/Progress/NoticePanel";
import { TintedCard } from "~/shared/ui/Layout/TintedCard";
import { TINTED_FIGURE, TINTED_MUTED } from "~/shared/ui/Layout/tintedCardLayout";

const TILES = "grid grid-cols-2 gap-3 @xl:grid-cols-3";
const LAST_TILE = "@max-xl:col-span-2";

type LeadProps = {
  value: string;
  unit: string;
  caption: string;
};

function Lead({ value, unit, caption }: LeadProps) {
  return (
    <p className="flex flex-col gap-1.5">
      <span className={twMerge(TINTED_FIGURE, "text-3xl/none")}>
        {value}
        <span className="text-sm font-normal text-gray-500 dark:text-gray-400">{unit}</span>
      </span>
      <span className={TINTED_MUTED}>{caption}</span>
    </p>
  );
}

type TouchdownProps = {
  landing: LandingDebrief;
};

function Touchdown({ landing }: TouchdownProps) {
  const { key, peakG, sinkRate, pitch, bank, isSinkFromSimulator } = landing;

  return (
    <>
      <Lead
        value={figure(sinkRate)}
        unit="fpm"
        caption={
          isSinkFromSimulator
            ? "Sink rate at touchdown, the simulator's own value"
            : "Sink rate at touchdown, worked out from the altitude"
        }
      />
      <dl className={TILES}>
        <DebriefFigure
          isTile
          label="Indicated speed"
          value={figure(key.moment.indicatedAirspeed)}
          unit="kt"
          note={`${formatKnots(key.moment.groundSpeed)} over the ground`}
        />
        <DebriefFigure isTile label="Pitch" value={formatAngle(pitch)} note={describeBank(bank)} />
        <DebriefFigure
          isTile
          label="Peak G"
          value={figure(peakG?.moment.gForce ?? null, 2)}
          note={peakG === null ? undefined : `${formatMoment(peakG.at - key.at)} from touchdown`}
          className={LAST_TILE}
        />
      </dl>
      {landingNotes(landing).map((note) => (
        <p key={note} className={TINTED_MUTED}>
          {note}
        </p>
      ))}
    </>
  );
}

function landingNotes({ bounces, earlierLandings }: LandingDebrief): string[] {
  return [
    ...(earlierLandings > 0
      ? [`This flight landed ${earlierLandings + 1} times. The debrief shows the last landing.`]
      : []),
    ...(bounces > 0
      ? [
          `The wheels left the runway again ${bounces === 1 ? "once" : `${bounces} times`} after touchdown. The figures are for the first touch.`,
        ]
      : []),
  ];
}

type LiftOffProps = {
  takeoff: TakeoffDebrief;
};

function LiftOff({ takeoff }: LiftOffProps) {
  const { key, peakG, rollLength, frame } = takeoff;

  return (
    <>
      <Lead
        value={figure(key.moment.indicatedAirspeed)}
        unit="kt"
        caption={`Indicated speed at lift-off, ${formatKnots(key.moment.groundSpeed)} over the ground`}
      />
      <dl className={TILES}>
        <DebriefFigure
          isTile
          label="Takeoff roll"
          value={figure(rollLength)}
          unit="m"
          note={
            frame.runway === null
              ? undefined
              : `${figure((rollLength / frame.runway.length) * 100)}% of the runway's length`
          }
        />
        <DebriefFigure
          isTile
          label="Pitch"
          value={formatAngle(key.moment.pitch)}
          note={describeBank(key.moment.bank)}
        />
        <DebriefFigure
          isTile
          label="Peak G"
          value={figure(peakG?.moment.gForce ?? null, 2)}
          note={peakG === null ? undefined : `${formatMoment(peakG.at - key.at)} from lift-off`}
          className={LAST_TILE}
        />
      </dl>
    </>
  );
}

type PickedMoment = {
  part: DebriefPart;
  at: number;
};

type Props = {
  airport: Pick<Airport, "iataCode">;
  part: TakeoffDebrief | LandingDebrief;
  partSwitch: ReactNode;
};

export function DebriefPartView({ airport, part, partSwitch }: Props) {
  const [picked, setPicked] = useState<PickedMoment | null>(null);
  const { key, caveat, frame } = part;
  const at = picked?.part === part.part ? picked.at : key.at;
  const pick = (moment: number) => setPicked({ part: part.part, at: moment });
  const isLanding = part.part === DebriefPart.Landing;

  return (
    <>
      {caveat !== null && (
        <NoticePanel
          tone="warning"
          icon={LuTimer}
          title="Not flown in real time"
          description={describeCaveat(caveat)}
        />
      )}
      {frame.runway === null && (
        <NoticePanel
          tone="neutral"
          icon={LuMapPinOff}
          title="Runway not found"
          description={`No runway MyPreflight has at ${airport.iataCode} matches the recording, so distances along it are left out.`}
        />
      )}
      <TintedCard title={isLanding ? "Touchdown" : "Lift-off"} aside={partSwitch} className="@container">
        {isLanding ? <Touchdown landing={part} /> : <LiftOff takeoff={part} />}
      </TintedCard>
      {isLanding ? (
        <LandingSections landing={part} airport={airport.iataCode} at={at} onPick={pick} />
      ) : (
        <TakeoffSections takeoff={part} airport={airport.iataCode} at={at} onPick={pick} />
      )}
    </>
  );
}
