import React, { useState } from "react";
import { LuMapPinOff, LuTimer } from "react-icons/lu";
import type { Airport } from "~/features/airport/model/airport.model";
import { LandingSections } from "~/features/debrief/components/Section/LandingSections";
import { TakeoffSections } from "~/features/debrief/components/Section/TakeoffSections";
import { DebriefPart, type LandingDebrief, type TakeoffDebrief } from "~/features/debrief/model/debrief.model";
import { describeCaveat } from "~/features/debrief/model/mapper/debriefFigures.mapper";
import { NoticePanel } from "~/features/flight/components/Dashboard/Tracking/Progress/NoticePanel";

type Props = {
  airport: Pick<Airport, "iataCode">;
  part: TakeoffDebrief | LandingDebrief;
  isFitted: boolean;
};

export function DebriefPartView({ airport, part, isFitted }: Props) {
  const { key, caveat, frame } = part;
  const [at, setAt] = useState(key.at);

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
      {part.part === DebriefPart.Landing ? (
        <LandingSections landing={part} airport={airport.iataCode} at={at} onPick={setAt} isFitted={isFitted} />
      ) : (
        <TakeoffSections takeoff={part} airport={airport.iataCode} at={at} onPick={setAt} isFitted={isFitted} />
      )}
    </>
  );
}
