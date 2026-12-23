import React, { useState } from "react";
import type { Airport } from "~/features/airport/model/airport.model";
import { DebriefPartSwitch } from "~/features/debrief/components/DebriefPartSwitch";
import { DebriefPartView } from "~/features/debrief/components/DebriefPartView";
import { DEBRIEF_PAGE, WIDE_DEBRIEF_PX } from "~/features/debrief/components/Section/debriefLayout";
import { DebriefPart, type LandingDebrief, type TakeoffDebrief } from "~/features/debrief/model/debrief.model";
import { useElementSize } from "~/shared/hooks/useElementSize";
import { TINTED_MUTED } from "~/shared/ui/Layout/tintedCardLayout";

type Props = {
  takeoff: TakeoffDebrief | null;
  landing: LandingDebrief | null;
  departure: Pick<Airport, "iataCode">;
  arrival: Pick<Airport, "iataCode">;
  landingAbsence: string;
};

export function DebriefParts({ takeoff, landing, departure, arrival, landingAbsence }: Props) {
  const { ref, width } = useElementSize<HTMLDivElement>();
  const [chosen, setChosen] = useState<DebriefPart | null>(null);
  const isWide = width >= WIDE_DEBRIEF_PX;
  const part = (chosen === DebriefPart.Takeoff ? takeoff : landing) ?? takeoff ?? landing;

  return (
    <div ref={ref} data-wide-page className={DEBRIEF_PAGE}>
      {isWide && (
        <>
          {takeoff === null ? (
            <p className={TINTED_MUTED}>Takeoff not recorded</p>
          ) : (
            <DebriefPartView airport={departure} part={takeoff} isFitted />
          )}
          {landing === null ? (
            <p className={TINTED_MUTED}>Landing {landingAbsence}</p>
          ) : (
            <DebriefPartView airport={arrival} part={landing} isFitted />
          )}
        </>
      )}
      {width > 0 && !isWide && part !== null && (
        <>
          <DebriefPartSwitch
            options={[
              { part: DebriefPart.Takeoff, isRecorded: takeoff !== null, absence: "not recorded" },
              { part: DebriefPart.Landing, isRecorded: landing !== null, absence: landingAbsence },
            ]}
            active={part.part}
            onChange={setChosen}
          />
          <DebriefPartView
            key={part.part}
            airport={part.part === DebriefPart.Takeoff ? departure : arrival}
            part={part}
            isFitted={false}
          />
        </>
      )}
    </div>
  );
}
