import React from "react";
import { LuMapPinOff, LuTimer } from "react-icons/lu";
import type { Airport } from "~/features/airport/model/airport.model";
import { ReplayCard } from "~/features/debrief/components/Replay/ReplayCard";
import { LandingSections } from "~/features/debrief/components/Section/LandingSections";
import { TakeoffSections } from "~/features/debrief/components/Section/TakeoffSections";
import { useReplay } from "~/features/debrief/hooks/useReplay";
import { DebriefPart, type LandingDebrief, type TakeoffDebrief } from "~/features/debrief/model/debrief.model";
import { describeCaveat } from "~/features/debrief/model/mapper/debriefFigures.mapper";
import { NoticePanel } from "~/features/flight/components/Dashboard/Tracking/Progress/NoticePanel";
import type { Flight } from "~/features/flight/model/flight.model";

type Props = {
  flight: Flight;
  airport: Airport;
  part: TakeoffDebrief | LandingDebrief;
};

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

export function DebriefPartView({ flight, airport, part }: Props) {
  const { closeUp, key, caveat, frame } = part;
  const replay = useReplay({ from: closeUp[0].at, to: closeUp[closeUp.length - 1].at, start: key.at });
  const notes = part.part === DebriefPart.Landing ? landingNotes(part) : [];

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
      {notes.map((note) => (
        <p key={note} className="text-sm text-gray-700 dark:text-gray-300">
          {note}
        </p>
      ))}
      <ReplayCard flight={flight} timezone={airport.timezone} part={part} replay={replay} />
      {part.part === DebriefPart.Landing ? (
        <LandingSections landing={part} replay={replay} />
      ) : (
        <TakeoffSections takeoff={part} replay={replay} />
      )}
    </>
  );
}
