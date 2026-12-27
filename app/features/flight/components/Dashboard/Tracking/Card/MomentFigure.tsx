import { twMerge } from "tailwind-merge";
import { MomentNote } from "~/features/flight/components/Dashboard/Tracking/Card/MomentNote";
import { ZuluTime } from "~/features/flight/components/Dashboard/Tracking/Card/ZuluTime";
import type { FlightMoment } from "~/features/flight/model/blockEvents.model";
import { momentLabel } from "~/features/flight/model/mapper/momentWords.mapper";
import { FigureLabel } from "~/shared/ui/Display/FigureLabel";
import { TINTED_FIGURE } from "~/shared/ui/Layout/tintedCardLayout";

type Props = FlightMoment & {
  now: Date;
};

export function MomentFigure({ event, moment, now }: Props) {
  return (
    <div className="min-w-0">
      <FigureLabel>{momentLabel(event, moment)}</FigureLabel>
      <ZuluTime at={moment.time} className={twMerge(TINTED_FIGURE, "block text-3xl/9")} />
      <p className="mt-0.5 text-sm text-gray-700 dark:text-gray-300">
        <MomentNote moment={moment} now={now} />
      </p>
    </div>
  );
}
