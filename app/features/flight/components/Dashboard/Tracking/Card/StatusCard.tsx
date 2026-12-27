import type { ReactNode } from "react";
import { MomentFigure } from "~/features/flight/components/Dashboard/Tracking/Card/MomentFigure";
import { NextStepRow } from "~/features/flight/components/Dashboard/Tracking/FlightProgressControl/NextStepRow";
import type { FlightMoment } from "~/features/flight/model/blockEvents.model";
import { TintedCard } from "~/shared/ui/Layout/TintedCard";

type Props = {
  title: string;
  /** The moment the view began with, shown beside the next one once it has happened. */
  reached?: FlightMoment;
  next: FlightMoment;
  /** Another time to watch for, beside the next moment. */
  ahead?: ReactNode;
  now: Date;
  /** Only the view the flight is in offers what moves it on. */
  hasNextStep: boolean;
  children?: ReactNode;
};

/** The first card of every view on a map: what comes next, when, and how it gets reported. */
export function StatusCard({ title, reached, next, ahead, now, hasNextStep, children }: Props) {
  return (
    <TintedCard title={title}>
      <div className="grid grid-cols-2 gap-4">
        {reached?.moment.provenance === "actual" && <MomentFigure {...reached} now={now} />}
        <MomentFigure {...next} now={now} />
        {ahead}
      </div>
      {children}
      {hasNextStep && <NextStepRow />}
    </TintedCard>
  );
}
