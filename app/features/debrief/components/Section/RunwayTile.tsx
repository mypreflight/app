import React, { type ReactNode } from "react";
import { DebriefTile } from "~/features/debrief/components/Section/DebriefTile";

type Props = {
  figures: ReactNode;
  controls: ReactNode;
  children: ReactNode;
};

export function RunwayTile({ figures, controls, children }: Props) {
  return (
    <DebriefTile title="On the runway" scale="Metres from the threshold" controls={controls} className="flex-1">
      <div className="min-h-0 flex-1">{children}</div>
      <dl className="grid shrink-0 grid-cols-2 gap-x-3 gap-y-1.5 border-t border-gray-200 pt-1 @min-[40rem]:auto-cols-fr @min-[40rem]:grid-flow-col @min-[40rem]:grid-cols-none dark:border-gray-800">
        {figures}
      </dl>
    </DebriefTile>
  );
}
