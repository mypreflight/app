import { Button } from "flowbite-react";
import { useState } from "react";
import { twMerge } from "tailwind-merge";
import { EntryTimeModal } from "~/features/flight/components/Dashboard/Tracking/Card/EntryTimeModal";
import { Countdown } from "~/features/flight/components/Dashboard/Tracking/Card/MomentNote";
import { ZuluTime } from "~/features/flight/components/Dashboard/Tracking/Card/ZuluTime";
import type { SetEntryTime } from "~/features/flight/hooks/useOceanicEntry";
import type { OceanicEntry } from "~/features/flight/model/oceanicEntry.model";
import { FigureLabel } from "~/shared/ui/Display/FigureLabel";
import { TINTED_FIGURE } from "~/shared/ui/Layout/tintedCardLayout";

type Props = {
  entry: OceanicEntry;
  now: Date;
  onSet: SetEntryTime;
};

/** The entry time in large figures, there before the entry and after it. */
export function EntryTimeFigure({ entry, now, onSet }: Props) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="min-w-0 flex-1">
      <div className="flex items-start justify-between gap-2">
        <div>
          <FigureLabel>Entry at {entry.fix}</FigureLabel>
          <ZuluTime at={entry.at} className={twMerge(TINTED_FIGURE, "block text-3xl/9")} />
        </div>
        <Button color="alternative" size="xs" onClick={() => setIsOpen(true)}>
          {entry.isSetByPilot ? "Change" : "Set time"}
          <span className="sr-only"> of the oceanic entry</span>
        </Button>
      </div>
      <p className="mt-0.5 text-sm text-gray-700 dark:text-gray-300">
        <Countdown at={entry.at} now={now} /> ·{" "}
        {entry.isSetByPilot ? (
          <>
            plan <ZuluTime at={entry.planned} />
          </>
        ) : (
          "flight plan"
        )}
      </p>
      {isOpen && <EntryTimeModal entry={entry} onSet={onSet} close={() => setIsOpen(false)} />}
    </div>
  );
}
