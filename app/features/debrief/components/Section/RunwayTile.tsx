import React, { type ReactNode } from "react";
import { DebriefTile } from "~/features/debrief/components/Section/DebriefTile";

type Props = {
  note?: string;
  controls: ReactNode;
  children: ReactNode;
};

export function RunwayTile({ note, controls, children }: Props) {
  return (
    <DebriefTile title="On the runway" scale={note} controls={controls} className="flex-1 gap-0 pb-1">
      <div className="min-h-0 flex-1">{children}</div>
    </DebriefTile>
  );
}
